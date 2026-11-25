import "server-only";
import type { MemberTokenPurpose, Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { randomToken, sha256Hex } from "@/lib/crypto";
import { absoluteUrl } from "@/lib/env";
import { INVITE_TTL_MS, RESET_TTL_MS } from "@/lib/auth/constants";

const TTL: Record<MemberTokenPurpose, number> = { INVITE: INVITE_TTL_MS, PASSWORD_RESET: RESET_TTL_MS };
const PATH: Record<MemberTokenPurpose, string> = { INVITE: "/uye/davet/", PASSWORD_RESET: "/uye/sifre-sifirla/" };

/**
 * Tek kullanımlık token üretir; aynı amaçlı önceki kullanılmamış token'lar geçersiz olur.
 * Ham token yalnızca dönüş değerinde (link) bulunur; DB'de SHA-256 özeti saklanır.
 */
export async function issueMemberToken(
  memberId: string,
  purpose: MemberTokenPurpose,
  tx: Prisma.TransactionClient | typeof db = db,
): Promise<{ token: string; url: string; expiresAt: Date }> {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + TTL[purpose]);
  await tx.memberToken.deleteMany({ where: { memberId, purpose, usedAt: null } });
  await tx.memberToken.create({ data: { memberId, purpose, tokenHash: sha256Hex(token), expiresAt } });
  return { token, url: absoluteUrl(`${PATH[purpose]}${token}`), expiresAt };
}

const TOKEN_RE = /^[A-Za-z0-9_-]{20,100}$/;

/** Geçerli (süresi dolmamış, kullanılmamış) token kaydı; değilse null. Tüketmez. */
export async function findValidMemberToken(token: string, purpose: MemberTokenPurpose) {
  if (typeof token !== "string" || !TOKEN_RE.test(token)) return null;
  const t = await db.memberToken.findUnique({
    where: { tokenHash: sha256Hex(token) },
    include: { member: { select: { id: true, firstName: true, status: true } } },
  });
  if (!t || t.purpose !== purpose || t.usedAt || t.expiresAt <= new Date()) return null;
  if (t.member.status === "DISABLED") return null;
  return t;
}

/**
 * Token'ı atomik olarak tüketir (eşzamanlı iki istekte yalnızca biri başarılı olur).
 * Başarılıysa üye kimliğini döndürür.
 */
export async function consumeMemberToken(
  token: string,
  purpose: MemberTokenPurpose,
  tx: Prisma.TransactionClient,
): Promise<string | null> {
  if (typeof token !== "string" || !TOKEN_RE.test(token)) return null;
  const hash = sha256Hex(token);
  const t = await tx.memberToken.findUnique({ where: { tokenHash: hash }, select: { id: true, memberId: true, purpose: true } });
  if (!t || t.purpose !== purpose) return null;
  const r = await tx.memberToken.updateMany({
    where: { id: t.id, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  });
  return r.count === 1 ? t.memberId : null;
}
