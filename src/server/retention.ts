// KVKK saklama süreleri + bakım — otomatik silme. Hem `pnpm retention` betiği hem testler kullanır.
// Not: "server-only" ve "@/" yolları kullanılmaz; tsx ile doğrudan çalışır.
import { readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import type { PrismaClient } from "../generated/prisma/client";
import { istanbulDateKey } from "../lib/time";

const DAY = 24 * 60 * 60 * 1000;

export const RETENTION = {
  /** Üyeye dönüşmeyen adaylar: oluşturulmadan 12 ay sonra */
  leadMonths: 12,
  /** Kullanılmış / süresi dolmuş davet ve sıfırlama token'ları: 1 gün sonra */
  tokenGraceDays: 1,
  /** İz kayıtları: 1 yıl */
  auditLogDays: 365,
  /** Hız sınırı sayaçları: pencere bittikten 1 gün sonra */
  rateLimitGraceDays: 1,
  /** Yarım kalmış yükleme ara dosyaları */
  tmpUploadHours: 6,
} as const;

export type RetentionResult = {
  leads: number;
  memberTokens: number;
  adminSessions: number;
  memberSessions: number;
  pendingLogins: number;
  rateLimits: number;
  auditLogs: number;
  tmpFiles: number;
  memberStatusSynced: number;
};

function monthsAgo(now: Date, months: number): Date {
  const d = new Date(now);
  d.setUTCMonth(d.getUTCMonth() - months);
  return d;
}

/** Üye durumunu üyelik tarihleriyle eşitler (FROZEN/EXPIRED/ACTIVE). INVITED ve DISABLED'a dokunmaz. */
async function syncMemberStatuses(db: PrismaClient, now: Date): Promise<number> {
  const today = new Date(`${istanbulDateKey(now)}T00:00:00.000Z`);
  const members = await db.member.findMany({
    where: { status: { in: ["ACTIVE", "FROZEN", "EXPIRED"] } },
    select: { id: true, status: true, memberships: { select: { startsOn: true, endsOn: true, frozenFrom: true, frozenUntil: true } } },
  });
  let changed = 0;
  for (const m of members) {
    const covering = m.memberships.filter((x) => x.startsOn <= today && today <= x.endsOn);
    const future = m.memberships.some((x) => x.startsOn > today);
    let next: typeof m.status;
    if (covering.length) {
      next = covering.every((x) => x.frozenFrom && x.frozenUntil && x.frozenFrom <= today && today < x.frozenUntil) ? "FROZEN" : "ACTIVE";
    } else {
      next = future ? "ACTIVE" : m.memberships.length ? "EXPIRED" : m.status;
    }
    if (next !== m.status) {
      await db.member.update({ where: { id: m.id }, data: { status: next } });
      changed++;
    }
  }
  return changed;
}

async function cleanTmpUploads(uploadDir: string | undefined, now: Date): Promise<number> {
  if (!uploadDir) return 0;
  const dir = path.join(path.resolve(uploadDir), "tmp");
  let n = 0;
  try {
    for (const name of await readdir(dir)) {
      if (!/^[a-f0-9]{32}$/.test(name)) continue;
      const f = path.join(dir, name);
      const s = await stat(f);
      if (now.getTime() - s.mtimeMs > RETENTION.tmpUploadHours * 3600_000) {
        await rm(f, { force: true });
        n++;
      }
    }
  } catch {
    /* dizin yoksa sorun değil */
  }
  return n;
}

export async function runRetention(db: PrismaClient, now = new Date(), opts: { uploadDir?: string } = {}): Promise<RetentionResult> {
  const ago = (days: number) => new Date(now.getTime() - days * DAY);

  // Dönüşmeyen adaylar (bağlı bekleyen referans ödülleri Cascade ile silinir).
  const leads = (await db.lead.deleteMany({
    where: { status: { not: "CONVERTED" }, convertedMemberId: null, createdAt: { lt: monthsAgo(now, RETENTION.leadMonths) } },
  })).count;

  const memberTokens = (await db.memberToken.deleteMany({
    where: { OR: [{ expiresAt: { lt: now } }, { usedAt: { lt: ago(RETENTION.tokenGraceDays) } }] },
  })).count;
  const adminSessions = (await db.adminSession.deleteMany({ where: { expiresAt: { lt: now } } })).count;
  const memberSessions = (await db.memberSession.deleteMany({ where: { expiresAt: { lt: now } } })).count;
  const pendingLogins = (await db.pendingLogin.deleteMany({ where: { expiresAt: { lt: now } } })).count;
  const rateLimits = (await db.rateLimit.deleteMany({ where: { resetAt: { lt: ago(RETENTION.rateLimitGraceDays) } } })).count;
  const auditLogs = (await db.auditLog.deleteMany({ where: { createdAt: { lt: ago(RETENTION.auditLogDays) } } })).count;
  const tmpFiles = await cleanTmpUploads(opts.uploadDir, now);
  const memberStatusSynced = await syncMemberStatuses(db, now);

  const result: RetentionResult = {
    leads, memberTokens, adminSessions, memberSessions, pendingLogins, rateLimits, auditLogs, tmpFiles, memberStatusSynced,
  };
  // Yalnızca sayılar (kişisel veri yok).
  await db.auditLog.create({ data: { actorId: null, action: "retention.run", meta: result } });
  return result;
}
