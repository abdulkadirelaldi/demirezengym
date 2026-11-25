// Biçimlendirme yardımcıları — gösterim her zaman Europe/Istanbul saat diliminde, para TRY.
const TZ = "Europe/Istanbul";

const dateLong = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" });
const dateShort = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, day: "numeric", month: "short" });
const timeFmt = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
const weekdayLong = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, weekday: "long" });
const weekdayShort = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, weekday: "short" });
const dayKeyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const money = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 });

export const formatDate = (iso: string) => dateLong.format(new Date(iso));
export const formatDateShort = (iso: string) => dateShort.format(new Date(iso));
export const formatTime = (iso: string) => timeFmt.format(new Date(iso));
export const formatWeekday = (iso: string) => weekdayLong.format(new Date(iso));
export const formatWeekdayShort = (iso: string) => weekdayShort.format(new Date(iso));
/** YYYY-MM-DD (İstanbul saatine göre) — dersleri günlere gruplamak için */
export const dayKey = (iso: string | Date) => dayKeyFmt.format(typeof iso === "string" ? new Date(iso) : iso);
/** "YYYY-MM-DD" tarih dizesini (saat dilimsiz) okunur biçime çevirir */
export const formatPlainDate = (ymd: string) => dateLong.format(new Date(`${ymd}T12:00:00Z`));
export const formatPlainDateShort = (ymd: string) => dateShort.format(new Date(`${ymd}T12:00:00Z`));

export const formatPrice = (kurus: number) => money.format(kurus / 100);

/** Türkçe büyük harf ("Demirezen" → "DEMİREZEN") */
export const upperTr = (s: string) => s.toLocaleUpperCase("tr-TR");

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function whatsappHref(number: string, text?: string) {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** Yalnızca http(s) bağlantılarına izin verir (ayarlardan gelen sosyal/harita linkleri için). */
export function safeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Harita gömme yalnızca Google (CSP frame-src ile uyumlu) */
export function safeMapEmbed(url: string | null | undefined): string | null {
  const safe = safeExternalUrl(url);
  if (!safe) return null;
  const u = new URL(safe);
  return u.protocol === "https:" && u.hostname === "www.google.com" && u.pathname.startsWith("/maps/embed") ? safe : null;
}

/** "Ahmet" → "Ahmet'in" gibi ekler zor; yalnızca baş harf büyütme */
export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toLocaleUpperCase("tr-TR"))
    .join("");
}
