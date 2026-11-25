"use server";
import { cookies, headers } from "next/headers";
import { requireAdmin } from "@/lib/auth";
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_TTL_MS, cookieOptions } from "@/lib/auth/constants";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createAdminSession, deleteOtherAdminSessions } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { adminChangePasswordSchema } from "@/lib/validation";
import { audit } from "@/server/audit";
import { FAILED, invalidate, parseForm, type PanelActionState } from "@/server/panel-helpers";

export async function changeAdminPasswordAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(adminChangePasswordSchema, formData);
  if (!p.ok) return p.state;
  try {
    const rl = await rateLimit(`apwchange:${admin.id}`, 5, 15 * 60 * 1000);
    if (!rl.ok) return { ok: false, message: "Çok fazla deneme yapıldı. Lütfen 15 dakika sonra tekrar deneyin." };
    const user = await db.adminUser.findUniqueOrThrow({ where: { id: admin.id }, select: { passwordHash: true } });
    if (!(await verifyPassword(p.data.currentPassword, user.passwordHash))) {
      return { ok: false, message: "Mevcut şifre hatalı.", fieldErrors: { currentPassword: ["Mevcut şifre hatalı."] } };
    }
    await db.adminUser.update({
      where: { id: admin.id },
      data: { passwordHash: await hashPassword(p.data.newPassword), failedLoginCount: 0, lockedUntil: null },
    });
    // Şifre değişince bu oturum da yenilenir (eski token geçersiz), diğer tüm oturumlar sonlandırılır.
    const { token, sessionId } = await createAdminSession(admin.id, (await headers()).get("user-agent"));
    const ended = (await deleteOtherAdminSessions(admin.id, sessionId)) - 1;
    (await cookies()).set(ADMIN_SESSION_COOKIE, token, cookieOptions(ADMIN_SESSION_TTL_MS / 1000));
    await audit(admin.id, "account.password_change", { type: "AdminUser", id: admin.id }, { endedSessions: Math.max(0, ended) });
    return { ok: true, message: ended > 0 ? `Şifre değiştirildi. Diğer ${ended} oturum sonlandırıldı.` : "Şifre değiştirildi." };
  } catch {
    return { ok: false, message: FAILED };
  }
}

export async function endOtherAdminSessionsAction(): Promise<void> {
  const admin = await requireAdmin();
  const ended = await deleteOtherAdminSessions(admin.id, admin.sessionId);
  await audit(admin.id, "account.end_other_sessions", { type: "AdminUser", id: admin.id }, { endedSessions: ended });
  invalidate();
}
