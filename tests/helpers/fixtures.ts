// Entegrasyon testleri için veri yardımcıları. Tüm test kayıtları işaretlidir ve temizlenir:
// - üyeler: telefon "+90554…" ; adaylar: ad "QA …" ; içerik: slug "qa-…"
import { hashPassword } from "@/lib/auth/password";
import { db } from "@/lib/db";
import { createMemberSession } from "@/lib/member-auth/session";
import { createAdminSession } from "@/lib/auth/session";
import { MEMBER_SESSION_COOKIE, ADMIN_SESSION_COOKIE } from "@/lib/auth/constants";
import { generateReferralCode } from "@/lib/referral";
import { addDaysToKey, keyToDbDate, todayKey } from "@/lib/time";
import { setCookie } from "./request-context";

export const QA = { phonePrefix: "+90554", namePrefix: "QA ", slugPrefix: "qa-", emailDomain: "qa.example.com" } as const;

let seq = 0;
export function uniquePhone(): string {
  seq++;
  const n = (Date.now() % 100_000) * 100 + (seq % 100);
  return `${QA.phonePrefix}${String(n).padStart(7, "0").slice(-7)}`;
}
export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function form(fields: Record<string, string | Blob | undefined>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) if (v !== undefined) fd.set(k, v);
  return fd;
}

export const MEMBER_PASSWORD = "Qa-Halter-Sifre-42";
let pwHash: string | null = null;

export async function createMember(opts: {
  status?: "ACTIVE" | "INVITED" | "FROZEN" | "EXPIRED" | "DISABLED";
  membership?: "active" | "expired" | "frozen" | "none";
  password?: boolean;
  firstName?: string;
} = {}) {
  pwHash ??= await hashPassword(MEMBER_PASSWORD);
  const status = opts.status ?? "ACTIVE";
  const m = await db.member.create({
    data: {
      firstName: opts.firstName ?? "Qa", lastName: "Üye", phone: uniquePhone(), status,
      referralCode: generateReferralCode(8),
      passwordHash: opts.password === false || status === "INVITED" ? null : pwHash,
    },
  });
  const t = todayKey();
  const ms = opts.membership ?? "active";
  if (ms === "active") {
    await db.membership.create({ data: { memberId: m.id, planName: "QA", startsOn: keyToDbDate(addDaysToKey(t, -5)), endsOn: keyToDbDate(addDaysToKey(t, 30)) } });
  } else if (ms === "expired") {
    await db.membership.create({ data: { memberId: m.id, planName: "QA", startsOn: keyToDbDate(addDaysToKey(t, -60)), endsOn: keyToDbDate(addDaysToKey(t, -1)) } });
  } else if (ms === "frozen") {
    await db.membership.create({
      data: {
        memberId: m.id, planName: "QA", startsOn: keyToDbDate(addDaysToKey(t, -5)), endsOn: keyToDbDate(addDaysToKey(t, 60)),
        frozenFrom: keyToDbDate(addDaysToKey(t, -1)), frozenUntil: keyToDbDate(addDaysToKey(t, 20)),
      },
    });
  }
  return m;
}

/** Üye olarak "giriş yapmış" istek bağlamı. */
export async function actAsMember(memberId: string) {
  const { token } = await createMemberSession(memberId, "vitest");
  setCookie(MEMBER_SESSION_COOKIE, token);
  return token;
}

export async function createAdmin(role: "OWNER" | "STAFF", opts: { totp?: boolean } = {}) {
  return db.adminUser.create({
    data: {
      email: `qa-${role.toLowerCase()}-${uid()}@${QA.emailDomain}`, name: `QA ${role}`, role,
      passwordHash: await hashPassword("Qa-Panel-Sifre-123"),
      ...(opts.totp ? { totpSecretEnc: "v1:dummy", totpEnabledAt: new Date() } : {}),
    },
  });
}

export async function actAsAdmin(userId: string) {
  const { token } = await createAdminSession(userId, "vitest");
  setCookie(ADMIN_SESSION_COOKIE, token);
  return token;
}

export async function createSession(opts: { capacity?: number; startsInMs?: number; status?: "SCHEDULED" | "CANCELLED" } = {}) {
  const tag = uid();
  const type = await db.classType.create({ data: { slug: `${QA.slugPrefix}${tag}`, name: `QA Ders ${tag}`, capacity: opts.capacity ?? 5 } });
  const start = new Date(Date.now() + (opts.startsInMs ?? 3 * 24 * 3600_000));
  const s = await db.classSession.create({
    data: { classTypeId: type.id, startsAt: start, endsAt: new Date(start.getTime() + 3600_000), capacity: opts.capacity ?? 5, status: opts.status ?? "SCHEDULED" },
  });
  return { type, session: s };
}

export async function cleanupQa() {
  await db.lead.deleteMany({ where: { OR: [{ fullName: { startsWith: QA.namePrefix } }, { phone: { startsWith: QA.phonePrefix } }] } });
  await db.member.deleteMany({ where: { phone: { startsWith: QA.phonePrefix } } });
  await db.classType.deleteMany({ where: { slug: { startsWith: QA.slugPrefix } } });
  await db.post.deleteMany({ where: { slug: { startsWith: QA.slugPrefix } } });
  await db.service.deleteMany({ where: { slug: { startsWith: QA.slugPrefix } } });
  await db.adminUser.deleteMany({ where: { email: { endsWith: `@${QA.emailDomain}` } } });
  await db.rateLimit.deleteMany({});
}
