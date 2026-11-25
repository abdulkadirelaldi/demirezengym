import "server-only";
import { db } from "@/lib/db";
import { LOCK_DURATION_MS, MAX_FAILED_LOGINS } from "./constants";
import { burnPasswordCheck, verifyPassword } from "./password";

export type CredentialResult =
  | { ok: true; user: { id: string; email: string; name: string }; twoFactor: boolean }
  | { ok: false; reason: "invalid" | "locked" };

/**
 * E-posta + şifre doğrulaması ve hesap kilidi.
 * - Kullanıcı yoksa/pasifse de bcrypt çalıştırılır (zamanlama eşitleme).
 * - 5 hatalı denemede hesap 15 dk kilitlenir; kilitliyken doğru şifre de reddedilir.
 * Çağıran iki durumda da kullanıcıya AYNI genel mesajı gösterir.
 */
export async function verifyAdminCredentials(emailRaw: string, password: string): Promise<CredentialResult> {
  const email = emailRaw.trim().toLowerCase();
  const user = await db.adminUser.findUnique({ where: { email } });
  if (!user || !user.isActive) {
    await burnPasswordCheck(password);
    return { ok: false, reason: "invalid" };
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    await burnPasswordCheck(password);
    return { ok: false, reason: "locked" };
  }
  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return { ok: false, reason: (await registerAdminFailure(user.id)) ? "locked" : "invalid" };

  const twoFactor = Boolean(user.totpEnabledAt && user.totpSecretEnc);
  // 2FA etkinse sayaç burada SIFIRLANMAZ: şifreyi bilen biri kod deneme sayacını sıfırlayamasın.
  if (!twoFactor) await completeAdminLogin(user.id);
  return { ok: true, user: { id: user.id, email: user.email, name: user.name }, twoFactor };
}

/** Hatalı deneme (şifre veya 2FA kodu). Eşiğe ulaşıldıysa hesabı kilitler ve true döner. */
export async function registerAdminFailure(userId: string): Promise<boolean> {
  const updated = await db.adminUser.update({
    where: { id: userId },
    data: { failedLoginCount: { increment: 1 } },
    select: { failedLoginCount: true },
  });
  if (updated.failedLoginCount >= MAX_FAILED_LOGINS) {
    await db.adminUser.update({
      where: { id: userId },
      data: { failedLoginCount: 0, lockedUntil: new Date(Date.now() + LOCK_DURATION_MS) },
    });
    return true;
  }
  return false;
}

export async function isAdminLocked(userId: string): Promise<boolean> {
  const u = await db.adminUser.findUnique({ where: { id: userId }, select: { lockedUntil: true, isActive: true } });
  return !u?.isActive || Boolean(u.lockedUntil && u.lockedUntil > new Date());
}

export async function completeAdminLogin(userId: string): Promise<void> {
  await db.adminUser.update({
    where: { id: userId },
    data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() },
  });
}
