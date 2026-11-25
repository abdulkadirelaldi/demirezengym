import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { generateReferralCode } from "@/lib/referral";
import { addDaysToKey, dbDateToKey, keyToDbDate, todayKey } from "@/lib/time";

type Tx = Prisma.TransactionClient;

/** Benzersiz davet kodu (çakışmada yeniden üretir). */
export async function uniqueReferralCode(tx: Tx | typeof db = db): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const code = generateReferralCode(i < 10 ? 6 : 7);
    if (!(await tx.member.findUnique({ where: { referralCode: code }, select: { id: true } }))) return code;
  }
  throw new Error("Davet kodu üretilemedi");
}

export type MembershipInput = {
  planId: string | null;
  planName: string | null;
  startsOn?: string;
  durationDays: number | null;
  priceTl: number | null; // kuruş
  membershipNote: string | null;
};

/**
 * Üyelik ekler. Plan seçildiyse ad/süre plandan alınır (süre elle verilmişse o geçerli).
 * Plan da süre de yoksa üyelik eklenmez (null döner).
 */
export async function addMembership(tx: Tx, memberId: string, input: MembershipInput) {
  const plan = input.planId ? await tx.plan.findUnique({ where: { id: input.planId } }) : null;
  const duration = input.durationDays ?? plan?.durationDays ?? null;
  const name = input.planName ?? plan?.name ?? null;
  if (!duration || !name) return null;
  const start = input.startsOn ?? todayKey();
  return tx.membership.create({
    data: {
      memberId,
      planId: plan?.id ?? null,
      planName: name,
      startsOn: keyToDbDate(start),
      endsOn: keyToDbDate(addDaysToKey(start, duration - 1)),
      priceKurus: input.priceTl ?? plan?.priceKurus ?? null,
      note: input.membershipNote,
    },
  });
}

export function membershipKeys(m: { startsOn: Date; endsOn: Date; frozenFrom: Date | null; frozenUntil: Date | null }) {
  return {
    startsOn: dbDateToKey(m.startsOn),
    endsOn: dbDateToKey(m.endsOn),
    frozenFrom: m.frozenFrom ? dbDateToKey(m.frozenFrom) : null,
    frozenUntil: m.frozenUntil ? dbDateToKey(m.frozenUntil) : null,
  };
}

/** "Ad Soyad Soyad2" → { firstName: "Ad", lastName: "Soyad Soyad2" }; tek kelimede soyad "-". */
export function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return { firstName: parts[0].slice(0, 60), lastName: "-" };
  return { firstName: parts.slice(0, -1).join(" ").slice(0, 60), lastName: parts.at(-1)!.slice(0, 60) };
}

/** Bildirim adresi: SiteSettings.email → yoksa aktif OWNER'ların e-postaları. */
export async function staffNotifyAddresses(): Promise<string[]> {
  const s = await db.siteSettings.findUnique({ where: { id: "singleton" }, select: { email: true } });
  if (s?.email) return [s.email];
  const owners = await db.adminUser.findMany({ where: { role: "OWNER", isActive: true }, select: { email: true }, take: 5 });
  return owners.map((o) => o.email);
}
