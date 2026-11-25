import "server-only";
import { db } from "@/lib/db";
import { LOCK_DURATION_MS, MAX_FAILED_LOGINS } from "@/lib/auth/constants";
import { burnPasswordCheck, verifyPassword } from "@/lib/auth/password";

export type MemberCredentialResult = { ok: true; memberId: string } | { ok: false; reason: "invalid" | "locked" };

/**
 * Telefon (E.164) + şifre. Üye yoksa, şifresi yoksa (davet kabul edilmemiş) veya kapalıysa da
 * bcrypt çalıştırılır; 5 hatada 15 dk kilit. Çağıran her durumda aynı genel mesajı gösterir.
 */
export async function verifyMemberCredentials(phoneE164: string | null, password: string): Promise<MemberCredentialResult> {
  const m = phoneE164 ? await db.member.findUnique({ where: { phone: phoneE164 } }) : null;
  if (!m || !m.passwordHash || m.status === "DISABLED" || m.status === "INVITED") {
    await burnPasswordCheck(password);
    return { ok: false, reason: "invalid" };
  }
  if (m.lockedUntil && m.lockedUntil > new Date()) {
    await burnPasswordCheck(password);
    return { ok: false, reason: "locked" };
  }
  if (!(await verifyPassword(password, m.passwordHash))) {
    const u = await db.member.update({
      where: { id: m.id },
      data: { failedLoginCount: { increment: 1 } },
      select: { failedLoginCount: true },
    });
    if (u.failedLoginCount >= MAX_FAILED_LOGINS) {
      await db.member.update({
        where: { id: m.id },
        data: { failedLoginCount: 0, lockedUntil: new Date(Date.now() + LOCK_DURATION_MS) },
      });
      return { ok: false, reason: "locked" };
    }
    return { ok: false, reason: "invalid" };
  }
  await db.member.update({
    where: { id: m.id },
    data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() },
  });
  return { ok: true, memberId: m.id };
}
