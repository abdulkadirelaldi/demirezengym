"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";
import {
  ADMIN_PENDING_COOKIE, ADMIN_SESSION_COOKIE, ADMIN_SESSION_TTL_MS, cookieOptions, deleteCookieOptions, PENDING_LOGIN_TTL_MS,
} from "@/lib/auth/constants";
import { completeAdminLogin, isAdminLocked, registerAdminFailure, verifyAdminCredentials } from "@/lib/auth/credentials";
import { safeNextPath } from "@/lib/auth/redirect";
import { createAdminSession, deleteAdminSessionByToken } from "@/lib/auth/session";
import { looksLikeTotp } from "@/lib/auth/totp";
import {
  consumeRecoveryCode, createPendingLogin, deletePendingLogin, getPendingLogin, recordPendingFailure, verifyAndConsumeTotp,
} from "@/lib/auth/two-factor";
import { getClientIp, hashIdentifier, hashIp } from "@/lib/ip";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { adminLoginSchema, formDataToObject } from "@/lib/validation";
import { audit } from "@/server/audit";
import type { PanelActionState } from "@/server/panel-helpers";

const WINDOW = 15 * 60 * 1000;
const GENERIC = "E-posta veya şifre hatalı ya da hesap geçici olarak kilitli. Lütfen tekrar deneyin.";

/** Giriş. Bu action doğası gereği requireAdmin() çağırmaz (oturum açmanın kendisi). */
export async function adminLoginAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const parsed = adminLoginSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return { ok: false, message: GENERIC };
  const { email, password, next } = parsed.data;

  const h = await headers();
  const ipHash = hashIp(getClientIp(h));
  const emailKey = `alogin:email:${hashIdentifier("email", email)}`;
  const [ipLimit, emailLimit] = await Promise.all([rateLimit(`alogin:ip:${ipHash}`, 20, WINDOW), rateLimit(emailKey, 10, WINDOW)]);
  if (!ipLimit.ok || !emailLimit.ok) return { ok: false, message: "Çok fazla deneme yapıldı. Lütfen 15 dakika sonra tekrar deneyin." };

  const result = await verifyAdminCredentials(email, password);
  if (!result.ok) {
    if (result.reason === "locked") await audit(null, "auth.locked_attempt", null, { ipHash: ipHash.slice(0, 16) });
    return { ok: false, message: GENERIC };
  }
  await resetRateLimit(emailKey);

  if (result.twoFactor) {
    // Henüz oturum AÇILMAZ: 5 dk geçerli bekleyen giriş → /panel/giris/dogrulama
    const pending = await createPendingLogin(result.user.id, safeNextPath(next));
    (await cookies()).set(ADMIN_PENDING_COOKIE, pending, cookieOptions(PENDING_LOGIN_TTL_MS / 1000));
    await audit(result.user.id, "auth.password_ok_2fa_pending");
    redirect("/panel/giris/dogrulama");
  }

  await startAdminSession(result.user.id, h.get("user-agent"));
  await audit(result.user.id, "auth.login", null, { method: "password" });
  redirect(safeNextPath(next));
}

/** Oturum sabitleme önlemi: önceki oturum çerezi silinir, her girişte yeni token üretilir. */
async function startAdminSession(userId: string, userAgent: string | null) {
  const jar = await cookies();
  const previous = jar.get(ADMIN_SESSION_COOKIE)?.value;
  if (previous) await deleteAdminSessionByToken(previous);
  const { token } = await createAdminSession(userId, userAgent);
  jar.set(ADMIN_SESSION_COOKIE, token, cookieOptions(ADMIN_SESSION_TTL_MS / 1000));
}

const CODE_GENERIC = "Kod hatalı veya süresi dolmuş. Lütfen tekrar deneyin.";
const RESTART = "Doğrulama süresi doldu veya çok fazla hatalı deneme yapıldı. Lütfen yeniden giriş yapın.";

/** 2. adım: TOTP kodu veya kurtarma kodu. Bekleyen giriş token'ı zorunlu. */
export async function verifyTwoFactorAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const jar = await cookies();
  const pending = await getPendingLogin(jar.get(ADMIN_PENDING_COOKIE)?.value);
  if (!pending) {
    jar.delete(deleteCookieOptions(ADMIN_PENDING_COOKIE));
    return { ok: false, message: RESTART };
  }
  const raw = formData.get("code");
  const code = typeof raw === "string" ? raw.trim().slice(0, 40) : "";
  if (!code) return { ok: false, message: "Kod zorunludur.", fieldErrors: { code: ["Kod zorunludur."] } };

  const h = await headers();
  const ipHash = hashIp(getClientIp(h));
  const [ipLimit, userLimit] = await Promise.all([
    rateLimit(`a2fa:ip:${ipHash}`, 20, WINDOW),
    rateLimit(`a2fa:user:${pending.userId}`, 20, 24 * 60 * 60 * 1000),
  ]);
  if (!ipLimit.ok || !userLimit.ok) return { ok: false, message: "Çok fazla deneme yapıldı. Lütfen daha sonra tekrar deneyin." };
  if (await isAdminLocked(pending.userId)) {
    await deletePendingLogin(pending.id);
    return { ok: false, message: RESTART };
  }
  const usingTotp = looksLikeTotp(code);
  const valid = usingTotp ? await verifyAndConsumeTotp(pending.userId, code) : await consumeRecoveryCode(pending.userId, code);
  if (!valid) {
    const locked = await registerAdminFailure(pending.userId);
    const left = await recordPendingFailure(pending.id);
    if (locked || left === 0) {
      if (locked) await audit(pending.userId, "auth.2fa_locked");
      await deletePendingLogin(pending.id);
      return { ok: false, message: RESTART };
    }
    return { ok: false, message: CODE_GENERIC, fieldErrors: { code: [CODE_GENERIC] } };
  }
  await deletePendingLogin(pending.id);
  jar.delete(deleteCookieOptions(ADMIN_PENDING_COOKIE));
  await completeAdminLogin(pending.userId);
  await startAdminSession(pending.userId, h.get("user-agent"));
  await audit(pending.userId, "auth.login", null, { method: usingTotp ? "totp" : "recovery_code" });
  redirect(safeNextPath(pending.nextPath));
}

export async function cancelTwoFactorAction(): Promise<void> {
  const jar = await cookies();
  const pending = await getPendingLogin(jar.get(ADMIN_PENDING_COOKIE)?.value);
  if (pending) await deletePendingLogin(pending.id);
  jar.delete(deleteCookieOptions(ADMIN_PENDING_COOKIE));
  redirect("/panel/giris");
}

export async function adminLogoutAction(): Promise<void> {
  const admin = await getCurrentAdmin();
  const jar = await cookies();
  const token = jar.get(ADMIN_SESSION_COOKIE)?.value;
  if (token) await deleteAdminSessionByToken(token);
  jar.delete(deleteCookieOptions(ADMIN_SESSION_COOKIE));
  if (admin) await audit(admin.id, "auth.logout");
  redirect("/panel/giris");
}
