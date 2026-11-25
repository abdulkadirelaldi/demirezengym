// Saat dilimi yardımcıları. Saklama UTC; giriş ve gösterim Europe/Istanbul. Saf modül (istemcide de kullanılabilir).
export const TZ = "Europe/Istanbul";

const partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: TZ,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function zonedParts(date: Date) {
  const out: Record<string, number> = {};
  for (const p of partsFormatter.formatToParts(date)) {
    if (p.type !== "literal") out[p.type] = Number(p.value);
  }
  return out as { year: number; month: number; day: number; hour: number; minute: number; second: number };
}

/** Verilen anda İstanbul'un UTC'den farkı (ms). */
function tzOffsetMs(date: Date): number {
  const p = zonedParts(date);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** "2026-11-20" + "14:30" (İstanbul yerel) → UTC Date. Geçersiz girişte null. */
export function istanbulToUtc(dateStr: string, timeStr: string): Date | null {
  const d = DATE_RE.exec(dateStr);
  const t = TIME_RE.exec(timeStr);
  if (!d || !t) return null;
  const [y, m, day] = [Number(d[1]), Number(d[2]), Number(d[3])];
  const [h, min] = [Number(t[1]), Number(t[2])];
  const guess = Date.UTC(y, m - 1, day, h, min);
  const check = new Date(Date.UTC(y, m - 1, day));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== day) return null;
  let ts = guess - tzOffsetMs(new Date(guess));
  ts = guess - tzOffsetMs(new Date(ts));
  return new Date(ts);
}

/** UTC Date → İstanbul'daki takvim günü "YYYY-MM-DD". */
export function istanbulDateKey(date: Date): string {
  const p = zonedParts(date);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

/** UTC Date → İstanbul'da "HH:mm". */
export function istanbulTimeKey(date: Date): string {
  const p = zonedParts(date);
  return `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
}

/** İstanbul'da bugünün anahtarı. */
export function todayKey(now: Date = new Date()): string {
  return istanbulDateKey(now);
}

/** "YYYY-MM-DD" üzerine gün ekler (takvim aritmetiği, saat diliminden bağımsız). */
export function addDaysToKey(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** b − a (gün). */
export function diffDays(aKey: string, bKey: string): number {
  const [ay, am, ad] = aKey.split("-").map(Number);
  const [by, bm, bd] = bKey.split("-").map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

/** "YYYY-MM-DD" için haftanın günü (1 = Pazartesi … 7 = Pazar). */
export function weekdayOfKey(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return wd === 0 ? 7 : wd;
}

/** Verilen İstanbul gününün bulunduğu haftanın pazartesisi. */
export function mondayOfKey(key: string): string {
  return addDaysToKey(key, 1 - weekdayOfKey(key));
}

export function isDateKey(value: string): boolean {
  return DATE_RE.test(value) && istanbulToUtc(value, "00:00") !== null;
}

export function isTimeKey(value: string): boolean {
  return TIME_RE.test(value);
}

/**
 * Prisma `@db.Date` alanları için: "YYYY-MM-DD" → UTC gece yarısı Date (gün kaymaz).
 * Okurken `dbDateToKey` kullanın.
 */
export function keyToDbDate(key: string): Date {
  return new Date(`${key}T00:00:00.000Z`);
}

export function dbDateToKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

const dateTimeFmt = new Intl.DateTimeFormat("tr-TR", {
  timeZone: TZ, day: "numeric", month: "long", year: "numeric", weekday: "long", hour: "2-digit", minute: "2-digit",
});
const dateFmt = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" });
const shortDateFmt = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
const dayHeaderFmt = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
const utcDateFmt = new Intl.DateTimeFormat("tr-TR", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });

export const formatDateTimeTR = (d: Date) => dateTimeFmt.format(d);
export const formatDateTR = (d: Date) => dateFmt.format(d);
export const formatShortDateTR = (d: Date) => shortDateFmt.format(d);
export const formatTimeTR = (d: Date) => timeFmt.format(d);
export const formatDayHeaderTR = (d: Date) => dayHeaderFmt.format(d);
/** "YYYY-MM-DD" (takvim günü) → "25 Kasım 2026" */
export const formatDateKeyTR = (key: string) => utcDateFmt.format(keyToDbDate(key));

const tryFmt = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 });
/** Kuruş → "₺1.250" */
export const formatKurus = (kurus: number) => tryFmt.format(kurus / 100);
