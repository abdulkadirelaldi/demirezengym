import "server-only";
// SÖZLEŞME — imzalar sabittir. Hepsi içeride requireMember() çağırır; oturum yoksa /uye/giris'e redirect eder.
// ÖNBELLEKLENMEZ (kişisel veri). Her sorguda memberId = oturumdaki üye (IDOR önlemi).
import { db } from "@/lib/db";
import { absoluteUrl } from "@/lib/env";
import { daysLeft, membershipStatusOn, pickCurrentMembership } from "@/lib/membership";
import { requireMember } from "@/lib/member-auth";
import { findValidMemberToken } from "@/lib/member-auth/tokens";
import { dbDateToKey, istanbulDateKey, todayKey } from "@/lib/time";
import { membershipKeys } from "@/server/members";
import { BOOK_CUTOFF_MS, CANCEL_CUTOFF_MS } from "@/server/booking";
import { mediaRefsByIds } from "@/server/media-refs";
import { loadSchedule } from "@/server/queries/public";
import type {
  MemberBookableSession, MemberDashboard, MemberMe, MemberMembership, MemberReferralSummary, ProgressPoint,
  PublicClassSession,
} from "./types";

const HOUR = 60 * 60 * 1000;

async function loadMe(memberId: string): Promise<MemberMe> {
  const m = await db.member.findUniqueOrThrow({
    where: { id: memberId },
    select: {
      id: true, firstName: true, lastName: true, phone: true, email: true, goals: true, referralCode: true,
      trainer: { select: { name: true, title: true, photoId: true, isPublished: true } },
    },
  });
  const photo = m.trainer?.photoId ? (await mediaRefsByIds([m.trainer.photoId])).get(m.trainer.photoId) ?? null : null;
  return {
    id: m.id, firstName: m.firstName, lastName: m.lastName, phone: m.phone, email: m.email, goals: m.goals,
    referralCode: m.referralCode,
    trainer: m.trainer ? { name: m.trainer.name, title: m.trainer.title, photo } : null,
  };
}

async function loadMemberships(memberId: string) {
  const rows = await db.membership.findMany({ where: { memberId }, orderBy: { endsOn: "desc" }, take: 50 });
  return rows.map((r) => ({ ...r, ...membershipKeys(r) }));
}

function toMembershipView(list: Awaited<ReturnType<typeof loadMemberships>>): MemberMembership {
  const today = todayKey();
  const m = pickCurrentMembership(list, today);
  if (!m) return null;
  return { planName: m.planName, startsOn: m.startsOn, endsOn: m.endsOn, daysLeft: daysLeft(m, today), status: membershipStatusOn(m, today) };
}

const num = (d: { toNumber(): number } | null) => (d === null ? null : d.toNumber());

function toProgressPoint(e: {
  id: string; recordedOn: Date; weightKg: { toNumber(): number } | null; bodyFatPct: { toNumber(): number } | null;
  muscleKg: { toNumber(): number } | null; chestCm: { toNumber(): number } | null; waistCm: { toNumber(): number } | null;
  hipCm: { toNumber(): number } | null; armCm: { toNumber(): number } | null; thighCm: { toNumber(): number } | null;
  note: string | null; photoId: string | null; createdByAdmin: boolean;
}): ProgressPoint {
  return {
    id: e.id, recordedOn: dbDateToKey(e.recordedOn), weightKg: num(e.weightKg), bodyFatPct: num(e.bodyFatPct),
    muscleKg: num(e.muscleKg), chestCm: num(e.chestCm), waistCm: num(e.waistCm), hipCm: num(e.hipCm),
    armCm: num(e.armCm), thighCm: num(e.thighCm), note: e.note,
    photoUrl: e.photoId ? `/uye/foto/${e.photoId}` : null, createdByAdmin: e.createdByAdmin,
  };
}

/** Ders listesine üyeye özel alanları ekler (rezervasyonu, yapabilir mi, iptal edebilir mi). */
async function decorateSessions(
  memberId: string,
  sessions: PublicClassSession[],
  memberships: Awaited<ReturnType<typeof loadMemberships>>,
  memberStatus: string,
): Promise<MemberBookableSession[]> {
  if (!sessions.length) return [];
  const bookings = await db.classBooking.findMany({
    where: { memberId, sessionId: { in: sessions.map((s) => s.id) }, status: { in: ["BOOKED", "ATTENDED"] } },
    select: { id: true, sessionId: true, status: true },
  });
  const mine = new Map(bookings.map((b) => [b.sessionId, b]));
  const now = Date.now();
  return sessions.map((s) => {
    const b = mine.get(s.id);
    const start = new Date(s.startsAt).getTime();
    const day = istanbulDateKey(new Date(s.startsAt));
    const covered = memberships.some(
      (m) => m.startsOn <= day && day <= m.endsOn && !(m.frozenFrom && m.frozenUntil && m.frozenFrom <= day && day < m.frozenUntil),
    );
    return {
      ...s,
      myBookingId: b?.id ?? null,
      canBook: !b && memberStatus !== "DISABLED" && covered && s.spotsLeft > 0 && start - now >= BOOK_CUTOFF_MS,
      canCancel: Boolean(b && b.status === "BOOKED" && start - now >= CANCEL_CUTOFF_MS),
    };
  });
}

async function memberStatusOf(memberId: string) {
  const m = await db.member.findUniqueOrThrow({ where: { id: memberId }, select: { status: true } });
  return m.status;
}

async function loadReferral(memberId: string, code: string): Promise<MemberReferralSummary> {
  const [settings, grouped] = await Promise.all([
    db.siteSettings.findUnique({ where: { id: "singleton" }, select: { referralRewardText: true, referralFriendText: true } }),
    db.referralReward.groupBy({ by: ["status"], where: { referrerId: memberId }, _count: { _all: true } }),
  ]);
  const count = (s: string) => grouped.find((g) => g.status === s)?._count._all ?? 0;
  const earned = count("EARNED") + count("GIVEN");
  return {
    code,
    shareUrl: absoluteUrl(`/davet/${code}`),
    rewardText: settings?.referralRewardText ?? "Arkadaşın üye olursa sana 1 ay ücretsiz",
    friendText: settings?.referralFriendText ?? "Davetle gelene ücretsiz deneme günü + kayıtta indirim",
    invited: grouped.reduce((n, g) => n + g._count._all, 0),
    joined: earned,
    rewardsEarned: earned,
    rewardsGiven: count("GIVEN"),
  };
}

async function upcomingBookedSessions(memberId: string, memberships: Awaited<ReturnType<typeof loadMemberships>>, status: string, take?: number) {
  const now = new Date();
  const bookings = await db.classBooking.findMany({
    where: { memberId, status: "BOOKED", session: { startsAt: { gt: now }, status: "SCHEDULED" } },
    orderBy: { session: { startsAt: "asc" } },
    take,
    select: { sessionId: true },
  });
  return bookingsToSessions(memberId, bookings.map((b) => b.sessionId), memberships, status);
}

async function bookingsToSessions(memberId: string, sessionIds: string[], memberships: Awaited<ReturnType<typeof loadMemberships>>, status: string) {
  if (!sessionIds.length) return [];
  const rows = await db.classSession.findMany({
    where: { id: { in: sessionIds } },
    orderBy: { startsAt: "asc" },
    include: {
      classType: { select: { name: true, slug: true, color: true } },
      trainer: { select: { name: true } },
      _count: { select: { bookings: { where: { status: { in: ["BOOKED", "ATTENDED"] } } } } },
    },
  });
  const sessions: PublicClassSession[] = rows.map((s) => ({
    id: s.id,
    classTypeName: s.classType.name,
    classTypeSlug: s.classType.slug,
    color: (["red", "white", "ink"].includes(s.classType.color ?? "") ? s.classType.color : null) as PublicClassSession["color"],
    trainerName: s.trainer?.name ?? null,
    startsAt: s.startsAt.toISOString(),
    endsAt: s.endsAt.toISOString(),
    capacity: s.capacity,
    spotsLeft: Math.max(0, s.capacity - s._count.bookings),
  }));
  return decorateSessions(memberId, sessions, memberships, status);
}

export async function getMemberDashboard(): Promise<MemberDashboard> {
  const { id } = await requireMember();
  const [me, memberships, status, first, latest] = await Promise.all([
    loadMe(id),
    loadMemberships(id),
    memberStatusOf(id),
    db.progressEntry.findFirst({ where: { memberId: id }, orderBy: [{ recordedOn: "asc" }, { createdAt: "asc" }] }),
    db.progressEntry.findFirst({ where: { memberId: id }, orderBy: [{ recordedOn: "desc" }, { createdAt: "desc" }] }),
  ]);
  const [upcomingBookings, referral] = await Promise.all([
    upcomingBookedSessions(id, memberships, status, 3),
    loadReferral(id, me.referralCode),
  ]);
  return {
    me,
    membership: toMembershipView(memberships),
    upcomingBookings,
    latestProgress: latest ? toProgressPoint(latest) : null,
    firstProgress: first ? toProgressPoint(first) : null,
    referral,
  };
}

export async function getMemberMe(): Promise<MemberMe> {
  const { id } = await requireMember();
  return loadMe(id);
}

/** recordedOn artan */
export async function getMemberProgress(): Promise<ProgressPoint[]> {
  const { id } = await requireMember();
  const rows = await db.progressEntry.findMany({
    where: { memberId: id },
    orderBy: [{ recordedOn: "asc" }, { createdAt: "asc" }],
    take: 500,
  });
  return rows.map(toProgressPoint);
}

/** Önümüzdeki 14 gün (from/to verilmezse) */
export async function getMemberSchedule(opts?: { from: Date; to: Date }): Promise<MemberBookableSession[]> {
  const { id } = await requireMember();
  const now = new Date();
  let from = opts?.from instanceof Date && !Number.isNaN(opts.from.getTime()) ? opts.from : now;
  let to = opts?.to instanceof Date && !Number.isNaN(opts.to.getTime()) ? opts.to : new Date(now.getTime() + 14 * 24 * HOUR);
  if (to.getTime() - from.getTime() > 62 * 24 * HOUR) to = new Date(from.getTime() + 62 * 24 * HOUR);
  if (from < now) from = now;
  const [sessions, memberships, status] = await Promise.all([loadSchedule(from, to), loadMemberships(id), memberStatusOf(id)]);
  return decorateSessions(id, sessions, memberships, status);
}

/** Gelecekteki aktif rezervasyonlar + son 30 günün geçmişi */
export async function getMemberBookings(): Promise<{ upcoming: MemberBookableSession[]; past: MemberBookableSession[] }> {
  const { id } = await requireMember();
  const now = new Date();
  const since = new Date(now.getTime() - 30 * 24 * HOUR);
  const [memberships, status, pastBookings] = await Promise.all([
    loadMemberships(id),
    memberStatusOf(id),
    db.classBooking.findMany({
      where: { memberId: id, session: { startsAt: { gte: since, lte: now } } },
      select: { sessionId: true },
      take: 100,
    }),
  ]);
  const [upcoming, pastAsc] = await Promise.all([
    upcomingBookedSessions(id, memberships, status),
    bookingsToSessions(id, pastBookings.map((b) => b.sessionId), memberships, status),
  ]);
  return { upcoming, past: pastAsc.reverse() };
}

export async function getMemberReferral(): Promise<MemberReferralSummary> {
  const { id } = await requireMember();
  const m = await db.member.findUniqueOrThrow({ where: { id }, select: { referralCode: true } });
  return loadReferral(id, m.referralCode);
}

/** Davet/şifre sıfırlama token'ı geçerli mi (sayfa render'ı için). Geçerliyse üyenin adı. */
export async function checkMemberToken(token: string, purpose: "INVITE" | "PASSWORD_RESET"): Promise<{ valid: boolean; firstName?: string }> {
  const t = await findValidMemberToken(token, purpose);
  return t ? { valid: true, firstName: t.member.firstName } : { valid: false };
}

