// Haftalık ders programı için gün listesi (İstanbul saatine göre). Yalnızca istek anında (connection() sonrası) çağrılır.
import type { ScheduleDay } from "./schedule-view";

const TZ = "Europe/Istanbul";
const key = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const long = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, weekday: "long" });
const short = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, weekday: "short" });
const date = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, day: "numeric", month: "short" });

export function nextDays(from: Date, count = 7): ScheduleDay[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(from.getTime() + i * 86400000);
    return { key: key.format(d), weekday: long.format(d), short: short.format(d), date: date.format(d) };
  });
}
