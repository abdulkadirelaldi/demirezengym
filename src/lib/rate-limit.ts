import "server-only";
import { db } from "@/lib/db";

export type RateLimitResult = { ok: boolean; count: number; remaining: number; resetAt: Date };

/**
 * Sabit pencereli hız sınırlama (DB tabanlı, Redis yok). Tek bir atomik
 * INSERT … ON CONFLICT DO UPDATE ile sayaç artırılır; pencere dolmuşsa aynı ifade içinde
 * sıfırlanır. Eşzamanlı isteklerde satır kilidi sayesinde sayım kaybolmaz.
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);
  const safeKey = key.slice(0, 200);
  const rows = await db.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${safeKey}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN ${resetAt} ELSE "RateLimit"."resetAt" END
    RETURNING "count", "resetAt"
  `;
  const row = rows[0];
  const count = Number(row.count);

  // Ara sıra süresi dolmuş kayıtları temizle (tablo şişmesin). Tam temizlik: scripts/retention.ts
  if (Math.random() < 0.02) {
    void db.rateLimit.deleteMany({ where: { resetAt: { lt: now } } }).catch(() => {});
  }

  return { ok: count <= limit, count, remaining: Math.max(0, limit - count), resetAt: new Date(row.resetAt) };
}

export async function resetRateLimit(key: string): Promise<void> {
  await db.rateLimit.deleteMany({ where: { key: key.slice(0, 200) } });
}
