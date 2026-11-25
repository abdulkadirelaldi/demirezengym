import "server-only";
// Panel okumaları önbelleksizdir ve her biri yetki kontrolü yapar (Data Access Layer).
import type { LeadSource, LeadStatus, MemberStatus, Prisma, RewardStatus } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/auth";
import { qrSvg, totpUri } from "@/lib/auth/totp";
import { decryptTotpSecret, remainingRecoveryCodes } from "@/lib/auth/two-factor";
import { isTotpKeyConfigured } from "@/lib/crypto";
import { db } from "@/lib/db";
import { daysLeft, membershipStatusOn, pickCurrentMembership } from "@/lib/membership";
import { addDaysToKey, istanbulToUtc, keyToDbDate, mondayOfKey, todayKey } from "@/lib/time";
import { membershipKeys } from "@/server/members";
import { mediaRefsByIds } from "@/server/media-refs";
import { mediaUsage } from "@/server/media-usage";

export const PAGE_SIZE = 25;

const dayRange = (key: string) => ({ gte: istanbulToUtc(key, "00:00")!, lt: istanbulToUtc(addDaysToKey(key, 1), "00:00")! });

// ───────────── Özet ─────────────

export async function getDashboardData() {
  const admin = await requireAdmin();
  const today = todayKey();
  const in7 = keyToDbDate(addDaysToKey(today, 7));
  const since90 = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const [newLeadCount, newLeads, expiring, todaySessions, leads90, converted90, activeMembers, earnedRewards, me] = await Promise.all([
    db.lead.count({ where: { status: "NEW" } }),
    db.lead.findMany({ where: { status: "NEW" }, orderBy: { createdAt: "desc" }, take: 8, select: { id: true, fullName: true, source: true, createdAt: true, phone: true } }),
    db.membership.findMany({
      where: { endsOn: { gte: keyToDbDate(today), lte: in7 }, member: { status: { not: "DISABLED" } } },
      orderBy: { endsOn: "asc" },
      take: 20,
      include: { member: { select: { id: true, firstName: true, lastName: true, phone: true } } },
    }),
    db.classSession.findMany({
      where: { startsAt: dayRange(today) },
      orderBy: { startsAt: "asc" },
      include: {
        classType: { select: { name: true } },
        trainer: { select: { name: true } },
        _count: { select: { bookings: { where: { status: { in: ["BOOKED", "ATTENDED", "NO_SHOW"] } } } } },
      },
    }),
    db.lead.count({ where: { createdAt: { gte: since90 } } }),
    db.lead.count({ where: { createdAt: { gte: since90 }, status: "CONVERTED" } }),
    db.member.count({ where: { status: { in: ["ACTIVE", "FROZEN"] } } }),
    db.referralReward.count({ where: { status: "EARNED" } }),
    db.adminUser.findUnique({ where: { id: admin.id }, select: { totpEnabledAt: true } }),
  ]);
  // Aynı üyenin daha uzun bir üyeliği varsa "bitmek üzere" sayılmaz.
  const later = expiring.length
    ? await db.membership.findMany({ where: { memberId: { in: expiring.map((e) => e.memberId) }, endsOn: { gt: in7 } }, select: { memberId: true } })
    : [];
  const renewed = new Set(later.map((l) => l.memberId));
  return {
    admin,
    newLeadCount,
    newLeads,
    expiring: expiring.filter((e) => !renewed.has(e.memberId)).map((e) => ({ ...e, daysLeft: daysLeft(membershipKeys(e), today) })),
    todaySessions,
    conversion: { leads: leads90, converted: converted90, rate: leads90 ? Math.round((converted90 / leads90) * 100) : null },
    activeMembers,
    earnedRewards,
    twoFactorEnabled: Boolean(me?.totpEnabledAt),
  };
}

// ───────────── Adaylar ─────────────

export async function listLeads(opts: { status?: LeadStatus; source?: LeadSource; q?: string; page: number }) {
  await requireAdmin();
  const q = opts.q?.trim().slice(0, 80);
  const where: Prisma.LeadWhereInput = {
    ...(opts.status ? { status: opts.status } : {}),
    ...(opts.source ? { source: opts.source } : {}),
    ...(q ? { OR: [{ fullName: { contains: q, mode: "insensitive" } }, { phone: { contains: q.replace(/\D/g, "") || q } }, { email: { contains: q, mode: "insensitive" } }] } : {}),
  };
  const [items, total, counts] = await Promise.all([
    db.lead.findMany({
      where, orderBy: { createdAt: "desc" }, skip: (opts.page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      include: { interestedPlan: { select: { name: true } } },
    }),
    db.lead.count({ where }),
    db.lead.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  return { items, total, counts: Object.fromEntries(counts.map((c) => [c.status, c._count._all])) as Partial<Record<LeadStatus, number>> };
}

export async function getLead(id: string) {
  await requireAdmin();
  const lead = await db.lead.findUnique({
    where: { id },
    include: {
      interestedPlan: { select: { id: true, name: true } },
      convertedMember: { select: { id: true, firstName: true, lastName: true } },
      referralReward: { include: { referrer: { select: { id: true, firstName: true, lastName: true } } } },
    },
  });
  if (!lead) return null;
  const [existingMember, otherLeads] = await Promise.all([
    db.member.findUnique({ where: { phone: lead.phone }, select: { id: true, firstName: true, lastName: true } }),
    db.lead.count({ where: { phone: lead.phone, NOT: { id } } }),
  ]);
  return { lead, existingMember, otherLeads };
}

// ───────────── Üyeler ─────────────

export async function listMembers(opts: { status?: MemberStatus | "EXPIRING"; q?: string; page: number }) {
  await requireAdmin();
  const q = opts.q?.trim().slice(0, 80);
  const today = todayKey();
  const digits = q?.replace(/\D/g, "");
  const where: Prisma.MemberWhereInput = {
    ...(opts.status && opts.status !== "EXPIRING" ? { status: opts.status } : {}),
    ...(opts.status === "EXPIRING"
      ? { memberships: { some: { endsOn: { gte: keyToDbDate(today), lte: keyToDbDate(addDaysToKey(today, 7)) } } }, status: { not: "DISABLED" } }
      : {}),
    ...(q
      ? {
          OR: [
            { firstName: { contains: q, mode: "insensitive" } },
            { lastName: { contains: q, mode: "insensitive" } },
            ...(digits && digits.length >= 3 ? [{ phone: { contains: digits.replace(/^0/, "") } }] : []),
            { email: { contains: q, mode: "insensitive" } },
            { referralCode: { equals: q.toUpperCase() } },
          ],
        }
      : {}),
  };
  const [rows, total, counts] = await Promise.all([
    db.member.findMany({
      where, orderBy: [{ createdAt: "desc" }], skip: (opts.page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      select: {
        id: true, firstName: true, lastName: true, phone: true, status: true, createdAt: true,
        memberships: { orderBy: { endsOn: "desc" }, take: 10 },
      },
    }),
    db.member.count({ where }),
    db.member.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const items = rows.map((r) => {
    const list = r.memberships.map((m) => ({ ...m, ...membershipKeys(m) }));
    const cur = pickCurrentMembership(list, today);
    return {
      ...r,
      current: cur ? { planName: cur.planName, endsOn: cur.endsOn, daysLeft: daysLeft(cur, today), status: membershipStatusOn(cur, today) } : null,
    };
  });
  return { items, total, counts: Object.fromEntries(counts.map((c) => [c.status, c._count._all])) as Partial<Record<MemberStatus, number>> };
}

export async function getMemberDetail(id: string) {
  await requireAdmin();
  const today = todayKey();
  const m = await db.member.findUnique({
    where: { id },
    include: {
      trainer: { select: { id: true, name: true } },
      referredBy: { select: { id: true, firstName: true, lastName: true } },
      memberships: { orderBy: { endsOn: "desc" }, include: { plan: { select: { name: true } } } },
      progressEntries: { orderBy: [{ recordedOn: "desc" }, { createdAt: "desc" }], take: 100 },
      bookings: {
        orderBy: { session: { startsAt: "desc" } },
        take: 40,
        include: { session: { include: { classType: { select: { name: true } } } } },
      },
      referralRewards: { orderBy: { createdAt: "desc" }, take: 20, include: { lead: { select: { id: true, fullName: true, status: true } } } },
      sourceLead: { select: { id: true, source: true, createdAt: true } },
      tokens: { where: { usedAt: null, expiresAt: { gt: new Date() } }, select: { purpose: true, expiresAt: true } },
    },
  });
  if (!m) return null;
  const memberships = m.memberships.map((x) => {
    const k = { ...x, ...membershipKeys(x) };
    return { ...k, status: membershipStatusOn(k, today), daysLeft: daysLeft(k, today), frozenNow: Boolean(k.frozenUntil && k.frozenFrom && k.frozenFrom <= today && today < k.frozenUntil) };
  });
  return { member: m, memberships, today };
}

export async function getTrainerOptions() {
  await requireAdmin();
  return db.trainer.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } });
}

export async function getPlanOptions() {
  await requireAdmin();
  return db.plan.findMany({ orderBy: [{ sortOrder: "asc" }], select: { id: true, name: true, durationDays: true, priceKurus: true } });
}

export async function searchMembersForBooking(q: string) {
  await requireAdmin();
  const s = q.trim().slice(0, 60);
  if (s.length < 2) return [];
  const digits = s.replace(/\D/g, "");
  return db.member.findMany({
    where: {
      status: { notIn: ["DISABLED"] },
      OR: [
        { firstName: { contains: s, mode: "insensitive" } },
        { lastName: { contains: s, mode: "insensitive" } },
        ...(digits.length >= 3 ? [{ phone: { contains: digits.replace(/^0/, "") } }] : []),
      ],
    },
    take: 10,
    select: { id: true, firstName: true, lastName: true, phone: true },
  });
}

// ───────────── Dersler ─────────────

export async function getWeekSessions(weekKey?: string) {
  await requireAdmin();
  const monday = mondayOfKey(weekKey && /^\d{4}-\d{2}-\d{2}$/.test(weekKey) ? weekKey : todayKey());
  const from = istanbulToUtc(monday, "00:00")!;
  const to = istanbulToUtc(addDaysToKey(monday, 7), "00:00")!;
  const [sessions, classTypes, trainers] = await Promise.all([
    db.classSession.findMany({
      where: { startsAt: { gte: from, lt: to } },
      orderBy: { startsAt: "asc" },
      include: {
        classType: { select: { id: true, name: true, color: true } },
        trainer: { select: { name: true } },
        _count: { select: { bookings: { where: { status: { in: ["BOOKED", "ATTENDED", "NO_SHOW"] } } } } },
      },
    }),
    db.classType.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.trainer.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
  ]);
  return { monday, sessions, classTypes, trainers };
}

export async function getClassTypes() {
  await requireAdmin();
  return db.classType.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { _count: { select: { sessions: true } } } });
}

export async function getSessionDetail(id: string) {
  await requireAdmin();
  const [s, trainers] = await Promise.all([
    db.classSession.findUnique({
      where: { id },
      include: {
        classType: true,
        trainer: { select: { id: true, name: true } },
        bookings: {
          orderBy: { createdAt: "asc" },
          include: { member: { select: { id: true, firstName: true, lastName: true, phone: true } } },
        },
      },
    }),
    db.trainer.findMany({ orderBy: [{ sortOrder: "asc" }], select: { id: true, name: true } }),
  ]);
  if (!s) return null;
  const seriesCount = s.seriesId ? await db.classSession.count({ where: { seriesId: s.seriesId, startsAt: { gte: s.startsAt }, status: "SCHEDULED" } }) : 0;
  return { session: s, trainers, seriesCount, isPast: s.startsAt.getTime() < Date.now() };
}

// ───────────── Referanslar ─────────────

export async function listRewards(opts: { status?: RewardStatus; page: number }) {
  await requireAdmin();
  const where = opts.status ? { status: opts.status } : {};
  const [items, total, counts] = await Promise.all([
    db.referralReward.findMany({
      where, orderBy: { createdAt: "desc" }, skip: (opts.page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      include: {
        referrer: { select: { id: true, firstName: true, lastName: true, phone: true } },
        lead: { select: { id: true, fullName: true, status: true, convertedMemberId: true } },
      },
    }),
    db.referralReward.count({ where }),
    db.referralReward.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const top = await db.referralReward.groupBy({
    by: ["referrerId"],
    where: { status: { in: ["EARNED", "GIVEN"] } },
    _count: { _all: true },
    orderBy: { _count: { referrerId: "desc" } },
    take: 5,
  });
  const topMembers = top.length ? await db.member.findMany({ where: { id: { in: top.map((t) => t.referrerId) } }, select: { id: true, firstName: true, lastName: true } }) : [];
  return {
    items, total,
    counts: Object.fromEntries(counts.map((c) => [c.status, c._count._all])) as Partial<Record<RewardStatus, number>>,
    top: top.map((t) => ({ count: t._count._all, member: topMembers.find((m) => m.id === t.referrerId) })),
  };
}

// ───────────── İçerik ─────────────

async function withMedia<T extends Record<string, unknown>>(rows: T[], keys: (keyof T)[]) {
  const ids = rows.flatMap((r) => keys.map((k) => r[k] as string | null));
  return mediaRefsByIds(ids);
}

export async function listServicesPanel() {
  await requireAdmin();
  const rows = await db.service.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return { rows, media: await withMedia(rows, ["coverId"]) };
}
export async function getServicePanel(id: string) {
  await requireAdmin();
  const row = await db.service.findUnique({ where: { id } });
  return row ? { row, media: await mediaRefsByIds([row.coverId]) } : null;
}

export async function listTrainersPanel() {
  await requireAdmin();
  const rows = await db.trainer.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return { rows, media: await withMedia(rows, ["photoId"]) };
}
export async function getTrainerPanel(id: string) {
  await requireAdmin();
  const row = await db.trainer.findUnique({ where: { id } });
  return row ? { row, media: await mediaRefsByIds([row.photoId]) } : null;
}

export async function listPlansPanel() {
  await requireAdmin();
  return db.plan.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], include: { _count: { select: { memberships: true } } } });
}
export async function getPlanPanel(id: string) {
  await requireAdmin();
  return db.plan.findUnique({ where: { id } });
}

export async function listTransformationsPanel() {
  await requireAdmin();
  const rows = await db.transformation.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return { rows, media: await withMedia(rows, ["beforeId", "afterId"]) };
}
export async function getTransformationPanel(id: string) {
  await requireAdmin();
  const row = await db.transformation.findUnique({ where: { id } });
  return row ? { row, media: await mediaRefsByIds([row.beforeId, row.afterId]) } : null;
}

export async function listTestimonialsPanel() {
  await requireAdmin();
  return db.testimonial.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
}
export async function getTestimonialPanel(id: string) {
  await requireAdmin();
  return db.testimonial.findUnique({ where: { id } });
}

export async function listFaqsPanel() {
  await requireAdmin();
  return db.faq.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
}
export async function getFaqPanel(id: string) {
  await requireAdmin();
  return db.faq.findUnique({ where: { id } });
}

export async function listGalleryPanel() {
  await requireAdmin();
  const rows = await db.galleryItem.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return { rows, media: await withMedia(rows, ["mediaId"]) };
}
export async function getGalleryPanel(id: string) {
  await requireAdmin();
  const row = await db.galleryItem.findUnique({ where: { id } });
  return row ? { row, media: await mediaRefsByIds([row.mediaId]) } : null;
}

export async function listPostsPanel() {
  await requireAdmin();
  return db.post.findMany({
    orderBy: [{ updatedAt: "desc" }],
    select: { id: true, title: true, slug: true, isPublished: true, publishedAt: true, updatedAt: true, category: true },
  });
}
export async function getPostPanel(id: string) {
  await requireAdmin();
  const row = await db.post.findUnique({ where: { id } });
  return row ? { row, media: await mediaRefsByIds([row.coverId]) } : null;
}

// ───────────── Medya ─────────────

export async function listMediaPanel(opts: { kind?: "IMAGE" | "VIDEO"; page: number; selectedId?: string }) {
  await requireAdmin();
  const take = 30;
  const where = opts.kind ? { kind: opts.kind } : {};
  const [rows, total] = await Promise.all([
    db.media.findMany({ where, orderBy: { createdAt: "desc" }, skip: (opts.page - 1) * take, take }),
    db.media.count({ where }),
  ]);
  const refs = await mediaRefsByIds(rows.map((r) => r.id));
  const selected = opts.selectedId ? await db.media.findUnique({ where: { id: opts.selectedId } }) : null;
  const selectedRefs = selected ? await mediaRefsByIds([selected.id, selected.posterId]) : new Map();
  return {
    rows, total, take, refs,
    selected: selected
      ? { row: selected, ref: selectedRefs.get(selected.id)!, poster: selected.posterId ? selectedRefs.get(selected.posterId) ?? null : null, usage: await mediaUsage(selected) }
      : null,
  };
}

// ───────────── Ayarlar / personel / hesap ─────────────

export async function getSettingsPanel() {
  await requireAdmin("OWNER");
  const s = await db.siteSettings.findUnique({ where: { id: "singleton" } });
  const media = s ? await mediaRefsByIds([s.heroImageId, s.heroVideoId, s.aboutVideoId]) : new Map();
  return { s, media };
}

export async function listStaff() {
  const admin = await requireAdmin("OWNER");
  const users = await db.adminUser.findMany({
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true, totpEnabledAt: true, lockedUntil: true, createdAt: true },
  });
  return { admin, users };
}

export async function getAccountData() {
  const admin = await requireAdmin(undefined, { allowWithoutTwoFactor: true });
  const [user, sessions] = await Promise.all([
    db.adminUser.findUniqueOrThrow({ where: { id: admin.id }, select: { email: true, name: true, lastLoginAt: true, role: true } }),
    db.adminSession.findMany({
      where: { userId: admin.id, expiresAt: { gt: new Date() } },
      orderBy: { lastSeenAt: "desc" },
      select: { id: true, createdAt: true, lastSeenAt: true, userAgent: true },
    }),
  ]);
  return { user, sessions, currentSessionId: admin.sessionId };
}

export type TwoFactorView =
  | { status: "unavailable" }
  | { status: "off" }
  | { status: "setup"; qrSvg: string; secret: string }
  | { status: "on"; remaining: number; enabledAt: string; canDisable: boolean };

/** 2FA bölümü. Kurulum sırasında sır yalnızca yöneticinin kendisine (no-store) gösterilir. */
export async function getTwoFactorView(): Promise<TwoFactorView> {
  const admin = await requireAdmin(undefined, { allowWithoutTwoFactor: true });
  const u = await db.adminUser.findUniqueOrThrow({ where: { id: admin.id }, select: { email: true, totpSecretEnc: true, totpEnabledAt: true } });
  if (u.totpEnabledAt) {
    return { status: "on", remaining: await remainingRecoveryCodes(admin.id), enabledAt: u.totpEnabledAt.toISOString(), canDisable: admin.role !== "OWNER" };
  }
  if (!isTotpKeyConfigured()) return { status: "unavailable" };
  if (!u.totpSecretEnc) return { status: "off" };
  try {
    const secret = decryptTotpSecret(admin.id, u.totpSecretEnc);
    return { status: "setup", secret, qrSvg: await qrSvg(totpUri(secret, u.email)) };
  } catch {
    return { status: "off" };
  }
}
