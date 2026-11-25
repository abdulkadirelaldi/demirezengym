import "server-only";
import { db } from "@/lib/db";
import { randomToken, sha256Hex } from "@/lib/crypto";
import { MEMBER_SESSION_REFRESH_AFTER_MS, MEMBER_SESSION_TTL_MS } from "@/lib/auth/constants";

export type SessionMember = { id: string; firstName: string; lastName: string; status: string };

export async function createMemberSession(memberId: string, userAgent?: string | null) {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + MEMBER_SESSION_TTL_MS);
  const created = await db.memberSession.create({
    data: { tokenHash: sha256Hex(token), memberId, expiresAt, userAgent: userAgent?.slice(0, 300) ?? null },
    select: { id: true },
  });
  await db.memberSession.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  return { token, expiresAt, sessionId: created.id };
}

/** Geçerli oturum → üye. DISABLED/INVITED üyenin oturumu geçersizdir. Süre en fazla günde bir kayar. */
export async function validateMemberSession(token: string): Promise<{ sessionId: string; member: SessionMember } | null> {
  if (!token || token.length > 100) return null;
  const s = await db.memberSession.findUnique({
    where: { tokenHash: sha256Hex(token) },
    include: { member: { select: { id: true, firstName: true, lastName: true, status: true } } },
  });
  if (!s) return null;
  const now = Date.now();
  if (s.expiresAt.getTime() <= now || s.member.status === "DISABLED" || s.member.status === "INVITED") {
    await db.memberSession.deleteMany({ where: { id: s.id } });
    return null;
  }
  if (now - s.lastSeenAt.getTime() > MEMBER_SESSION_REFRESH_AFTER_MS) {
    await db.memberSession.update({
      where: { id: s.id },
      data: { lastSeenAt: new Date(now), expiresAt: new Date(now + MEMBER_SESSION_TTL_MS) },
    });
  }
  return { sessionId: s.id, member: s.member };
}

export async function deleteMemberSessionByToken(token: string): Promise<void> {
  await db.memberSession.deleteMany({ where: { tokenHash: sha256Hex(token) } });
}

export async function deleteMemberSessions(memberId: string, exceptSessionId?: string): Promise<number> {
  const r = await db.memberSession.deleteMany({
    where: { memberId, ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}) },
  });
  return r.count;
}
