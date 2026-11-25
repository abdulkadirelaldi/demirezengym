"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { verifyPassword } from "@/lib/auth/password";
import { deleteOtherAdminSessions } from "@/lib/auth/session";
import { generateTotpSecret, looksLikeTotp } from "@/lib/auth/totp";
import { consumeRecoveryCode, encryptTotpSecret, replaceRecoveryCodes, verifyAndConsumeTotp } from "@/lib/auth/two-factor";
import { isTotpKeyConfigured } from "@/lib/crypto";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/server/audit";
import { FAILED, formString, invalidate } from "@/server/panel-helpers";

export type TwoFactorState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
  recoveryCodes?: string[];
} | null;

const TOO_MANY = "Çok fazla deneme yapıldı. Lütfen 15 dakika sonra tekrar deneyin.";
const BAD_CODE = "Kod hatalı. Uygulamadaki güncel 6 haneli kodu girin.";
// 2FA kurulum/yönetimi OWNER'ın zorunlu kurulum ekranından da çağrılır.
const SETUP = { allowWithoutTwoFactor: true } as const;

async function manageLimit(userId: string) {
  return (await rateLimit(`2fa-manage:${userId}`, 10, 15 * 60 * 1000)).ok;
}

/** Kurulumu başlat: yeni sır üretilir, şifreli saklanır (henüz etkin değil). */
export async function startTotpSetupAction(): Promise<void> {
  const admin = await requireAdmin(undefined, SETUP);
  if (!isTotpKeyConfigured()) return;
  const user = await db.adminUser.findUniqueOrThrow({ where: { id: admin.id }, select: { totpEnabledAt: true } });
  if (user.totpEnabledAt) return;
  await db.adminUser.update({
    where: { id: admin.id },
    data: { totpSecretEnc: encryptTotpSecret(admin.id, generateTotpSecret()), totpLastUsedStep: null },
  });
  await audit(admin.id, "2fa.setup_start", { type: "AdminUser", id: admin.id });
  invalidate();
}

export async function cancelTotpSetupAction(): Promise<void> {
  const admin = await requireAdmin(undefined, SETUP);
  await db.adminUser.updateMany({ where: { id: admin.id, totpEnabledAt: null }, data: { totpSecretEnc: null, totpLastUsedStep: null } });
  invalidate();
}

/** İlk kodla doğrula → etkinleştir → kurtarma kodlarını BİR KEZ döndür. Diğer oturumlar sonlandırılır. */
export async function confirmTotpSetupAction(_prev: TwoFactorState, formData: FormData): Promise<TwoFactorState> {
  const admin = await requireAdmin(undefined, SETUP);
  if (!(await manageLimit(admin.id))) return { ok: false, message: TOO_MANY };
  const code = formString(formData, "code", 20);
  if (!looksLikeTotp(code)) return { ok: false, message: BAD_CODE, fieldErrors: { code: [BAD_CODE] } };
  try {
    if (!(await verifyAndConsumeTotp(admin.id, code, { requireEnabled: false }))) {
      return { ok: false, message: BAD_CODE, fieldErrors: { code: [BAD_CODE] } };
    }
    const r = await db.adminUser.updateMany({
      where: { id: admin.id, totpEnabledAt: null, totpSecretEnc: { not: null } },
      data: { totpEnabledAt: new Date() },
    });
    if (r.count !== 1) return { ok: false, message: FAILED };
    const recoveryCodes = await replaceRecoveryCodes(admin.id);
    const ended = await deleteOtherAdminSessions(admin.id, admin.sessionId);
    await audit(admin.id, "2fa.enable", { type: "AdminUser", id: admin.id }, { endedSessions: ended });
    invalidate();
    return { ok: true, message: "İki aşamalı doğrulama etkinleştirildi. Kurtarma kodlarınızı şimdi güvenli bir yere kaydedin.", recoveryCodes };
  } catch {
    return { ok: false, message: FAILED };
  }
}

/** Devre dışı bırak: şifre + kod zorunlu. OWNER için 2FA zorunlu olduğundan OWNER kapatamaz. */
export async function disableTotpAction(_prev: TwoFactorState, formData: FormData): Promise<TwoFactorState> {
  const admin = await requireAdmin();
  if (admin.role === "OWNER") return { ok: false, message: "Yönetici (OWNER) hesaplarında iki aşamalı doğrulama zorunludur; kapatılamaz." };
  if (!(await manageLimit(admin.id))) return { ok: false, message: TOO_MANY };
  const password = formString(formData, "password");
  const code = formString(formData, "code", 40);
  try {
    const user = await db.adminUser.findUniqueOrThrow({ where: { id: admin.id }, select: { passwordHash: true } });
    if (!password || !(await verifyPassword(password, user.passwordHash))) {
      return { ok: false, message: "Şifre hatalı.", fieldErrors: { password: ["Şifre hatalı."] } };
    }
    const ok = code && (looksLikeTotp(code) ? await verifyAndConsumeTotp(admin.id, code) : await consumeRecoveryCode(admin.id, code));
    if (!ok) return { ok: false, message: "Kod hatalı.", fieldErrors: { code: ["Kod hatalı."] } };
    await db.$transaction([
      db.recoveryCode.deleteMany({ where: { userId: admin.id } }),
      db.adminUser.update({ where: { id: admin.id }, data: { totpSecretEnc: null, totpEnabledAt: null, totpLastUsedStep: null } }),
    ]);
    await audit(admin.id, "2fa.disable", { type: "AdminUser", id: admin.id });
    invalidate();
    return { ok: true, message: "İki aşamalı doğrulama kapatıldı." };
  } catch {
    return { ok: false, message: FAILED };
  }
}

/** Kurtarma kodlarını yenile (eski kodlar geçersiz olur). Güncel TOTP kodu zorunlu. */
export async function regenerateRecoveryCodesAction(_prev: TwoFactorState, formData: FormData): Promise<TwoFactorState> {
  const admin = await requireAdmin();
  if (!(await manageLimit(admin.id))) return { ok: false, message: TOO_MANY };
  const code = formString(formData, "code", 20);
  try {
    if (!looksLikeTotp(code) || !(await verifyAndConsumeTotp(admin.id, code))) {
      return { ok: false, message: BAD_CODE, fieldErrors: { code: [BAD_CODE] } };
    }
    const recoveryCodes = await replaceRecoveryCodes(admin.id);
    await audit(admin.id, "2fa.recovery_regenerate", { type: "AdminUser", id: admin.id });
    invalidate();
    return { ok: true, message: "Yeni kurtarma kodları oluşturuldu; eskiler artık geçersiz.", recoveryCodes };
  } catch {
    return { ok: false, message: FAILED };
  }
}

/** Zorunlu kurulum ekranından devam (kodlar kaydedildikten sonra). */
export async function finishSetupAction(): Promise<void> {
  await requireAdmin();
  redirect("/panel");
}
