import "server-only";
import { db } from "@/lib/db";
import { randomToken, sha256Hex } from "@/lib/crypto";
import type { AdminRole } from "@/generated/prisma/client";
import { ADMIN_SESSION_REFRESH_AFTER_MS, ADMIN_SESSION_TTL_MS } from "./constants";

export type SessionAdmin = { id: string; email: string; name: string; role: AdminRole; totpEnabled: boolean };
export type ValidAdminSession = { sessionId: string; user: SessionAdmin };

export const hashSessionToken = (token: string) => sha256Hex(token);

export async function createAdminSession(userId: string, userAgent?: string | null) {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + ADMIN_SESSION_TTL_MS);
  const created = await db.adminSession.create({
    data: { tokenHash: hashSessionToken(token), userId, expiresAt, userAgent: userAgent?.slice(0, 300) ?? null },
    select: { id: true },
  });
  await db.adminSession.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  return { token, expiresAt, sessionId: created.id };
}

/** Token'ı doğrular; geçerliyse süreyi kaydırır. Pasif kullanıcının oturumu geçersizdir. */
export async function validateAdminSession(token: string): Promise<ValidAdminSession | null> {
  if (!token || token.length > 100) return null;
  const session = await db.adminSession.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    include: { user: { select: { id: true, email: true, name: true, role: true, isActive: true, totpEnabledAt: true } } },
  });
  if (!session) return null;
  const now = Date.now();
  if (session.expiresAt.getTime() <= now || !session.user.isActive) {
    await db.adminSession.deleteMany({ where: { id: session.id } });
    return null;
  }
  if (now - session.lastSeenAt.getTime() > ADMIN_SESSION_REFRESH_AFTER_MS) {
    await db.adminSession.update({
      where: { id: session.id },
      data: { lastSeenAt: new Date(now), expiresAt: new Date(now + ADMIN_SESSION_TTL_MS) },
    });
  }
  const { id, email, name, role, totpEnabledAt } = session.user;
  return { sessionId: session.id, user: { id, email, name, role, totpEnabled: Boolean(totpEnabledAt) } };
}

export async function deleteAdminSessionByToken(token: string): Promise<void> {
  await db.adminSession.deleteMany({ where: { tokenHash: hashSessionToken(token) } });
}

export async function deleteOtherAdminSessions(userId: string, keepSessionId: string): Promise<number> {
  const r = await db.adminSession.deleteMany({ where: { userId, id: { not: keepSessionId } } });
  return r.count;
}
