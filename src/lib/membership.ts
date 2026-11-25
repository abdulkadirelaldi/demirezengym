// Üyelik durumu hesaplama — saf fonksiyonlar (takvim günleri "YYYY-MM-DD", İstanbul).
import { diffDays } from "@/lib/time";

export type MembershipLike = {
  startsOn: string; // YYYY-MM-DD
  endsOn: string; // YYYY-MM-DD (dahil)
  frozenFrom: string | null;
  frozenUntil: string | null; // hariç
};

export type MembershipStatus = "ACTIVE" | "FROZEN" | "EXPIRED";

export function isFrozenOn(m: MembershipLike, dayKey: string): boolean {
  return Boolean(m.frozenFrom && m.frozenUntil && m.frozenFrom <= dayKey && dayKey < m.frozenUntil);
}

export function membershipStatusOn(m: MembershipLike, dayKey: string): MembershipStatus {
  if (m.endsOn < dayKey) return "EXPIRED";
  if (isFrozenOn(m, dayKey)) return "FROZEN";
  return "ACTIVE";
}

/** Bitişe kalan gün (bugün dahil değil); geçmişse 0. */
export function daysLeft(m: MembershipLike, dayKey: string): number {
  return Math.max(0, diffDays(dayKey, m.endsOn));
}

/**
 * Gösterilecek üyelik: bugünü kapsayan (en geç biten) → yoksa gelecekte başlayan en yakın →
 * yoksa en son biten. Liste boşsa null.
 */
export function pickCurrentMembership<T extends MembershipLike>(list: T[], dayKey: string): T | null {
  const covering = list.filter((m) => m.startsOn <= dayKey && dayKey <= m.endsOn).sort((a, b) => (a.endsOn < b.endsOn ? 1 : -1));
  if (covering[0]) return covering[0];
  const future = list.filter((m) => m.startsOn > dayKey).sort((a, b) => (a.startsOn < b.startsOn ? -1 : 1));
  if (future[0]) return future[0];
  const past = [...list].sort((a, b) => (a.endsOn < b.endsOn ? 1 : -1));
  return past[0] ?? null;
}

/** Verilen günde ders rezervasyonu yapılabilir mi (üyelik o günü kapsıyor ve dondurulmamış)? */
export function canAttendOn<T extends MembershipLike>(list: T[], dayKey: string): boolean {
  return list.some((m) => m.startsOn <= dayKey && dayKey <= m.endsOn && !isFrozenOn(m, dayKey));
}
