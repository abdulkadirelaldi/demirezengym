import "server-only";
import { db } from "@/lib/db";
import { decryptField, encryptField, getTotpKey, randomToken, sha256Hex } from "@/lib/crypto";
import { PENDING_LOGIN_MAX_ATTEMPTS, PENDING_LOGIN_TTL_MS } from "./constants";
import { generateRecoveryCodes, hashRecoveryCode, matchTotpStep } from "./totp";

// AAD olarak kullanıcı kimliği: şifreli sır başka bir kullanıcının satırına kopyalanırsa çözülmez.
export function encryptTotpSecret(userId: string, secretBase32: string): string {
  return encryptField(secretBase32, getTotpKey(), `totp:${userId}`);
}
export function decryptTotpSecret(userId: string, payload: string): string {
  return decryptField(payload, getTotpKey(), `totp:${userId}`);
}

/**
 * TOTP kodunu doğrular ve TÜKETİR: kodun adımı son kullanılandan büyük olmalı.
 * Koşullu updateMany sayesinde aynı kod eşzamanlı iki istekte de yalnızca bir kez kabul edilir.
 */
export async function verifyAndConsumeTotp(
  userId: string,
  code: string,
  opts: { requireEnabled?: boolean; now?: number } = {},
): Promise<boolean> {
  const { requireEnabled = true, now = Date.now() } = opts;
  const user = await db.adminUser.findUnique({ where: { id: userId }, select: { totpSecretEnc: true, totpEnabledAt: true } });
  if (!user?.totpSecretEnc) return false;
  if (requireEnabled && !user.totpEnabledAt) return false;
  let secret: string;
  try {
    secret = decryptTotpSecret(userId, user.totpSecretEnc);
  } catch {
    return false;
  }
  const step = matchTotpStep(secret, code, now);
  if (step === null) return false;
  const r = await db.adminUser.updateMany({
    where: { id: userId, OR: [{ totpLastUsedStep: null }, { totpLastUsedStep: { lt: step } }] },
    data: { totpLastUsedStep: step },
  });
  return r.count === 1;
}

export async function consumeRecoveryCode(userId: string, code: string): Promise<boolean> {
  const r = await db.recoveryCode.updateMany({
    where: { userId, codeHash: hashRecoveryCode(code), usedAt: null },
    data: { usedAt: new Date() },
  });
  return r.count === 1;
}

/** Eski kodları siler, yeni 8 kod üretir; ham kodlar yalnızca bir kez (dönüş değeri) görülür. */
export async function replaceRecoveryCodes(userId: string): Promise<string[]> {
  const codes = generateRecoveryCodes();
  await db.$transaction([
    db.recoveryCode.deleteMany({ where: { userId } }),
    db.recoveryCode.createMany({ data: codes.map((c) => ({ userId, codeHash: hashRecoveryCode(c) })) }),
  ]);
  return codes;
}

export async function remainingRecoveryCodes(userId: string): Promise<number> {
  return db.recoveryCode.count({ where: { userId, usedAt: null } });
}

// ── Bekleyen giriş (şifre doğru, 2FA kodu bekleniyor) ──

export async function createPendingLogin(userId: string, nextPath: string | null): Promise<string> {
  const token = randomToken(32);
  await db.pendingLogin.deleteMany({ where: { OR: [{ userId }, { expiresAt: { lt: new Date() } }] } });
  await db.pendingLogin.create({
    data: {
      tokenHash: sha256Hex(token),
      userId,
      nextPath: nextPath?.slice(0, 200) ?? null,
      expiresAt: new Date(Date.now() + PENDING_LOGIN_TTL_MS),
    },
  });
  return token;
}

export type PendingLoginRecord = { id: string; userId: string; nextPath: string | null; attempts: number };

export async function getPendingLogin(token: string | undefined, now = Date.now()): Promise<PendingLoginRecord | null> {
  if (!token || token.length > 100) return null;
  const p = await db.pendingLogin.findUnique({ where: { tokenHash: sha256Hex(token) } });
  if (!p) return null;
  if (p.expiresAt.getTime() <= now || p.attempts >= PENDING_LOGIN_MAX_ATTEMPTS) {
    await db.pendingLogin.deleteMany({ where: { id: p.id } });
    return null;
  }
  return { id: p.id, userId: p.userId, nextPath: p.nextPath, attempts: p.attempts };
}

export async function recordPendingFailure(id: string): Promise<number> {
  const p = await db.pendingLogin.update({ where: { id }, data: { attempts: { increment: 1 } }, select: { attempts: true } });
  const left = PENDING_LOGIN_MAX_ATTEMPTS - p.attempts;
  if (left <= 0) await db.pendingLogin.deleteMany({ where: { id } });
  return Math.max(0, left);
}

export async function deletePendingLogin(id: string): Promise<void> {
  await db.pendingLogin.deleteMany({ where: { id } });
}
