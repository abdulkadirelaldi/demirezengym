import { createHash } from "node:crypto";
import { getEnv } from "@/lib/env";

type HeaderGetter = { get(name: string): string | null };

/**
 * İstemci IP'si. Uygulama yalnızca tek bir ters vekil (nginx) arkasında çalışır; nginx
 * `X-Forwarded-For $remote_addr` ile istemcinin gönderdiği başlığı EZER. Yine de listedeki
 * EN SAĞDAKİ değer alınır (sahte önekler etkisiz).
 */
export function getClientIp(headers: HeaderGetter): string {
  const xff = headers.get("x-forwarded-for");
  if (xff) {
    const parts = xff.split(",").map((p) => p.trim()).filter(Boolean);
    const last = parts.at(-1);
    if (last) return normalizeIpForBucket(last.slice(0, 64));
  }
  const real = headers.get("x-real-ip")?.trim();
  if (real) return normalizeIpForBucket(real.slice(0, 64));
  return "unknown";
}

/**
 * Hız sınırı / özet için IP kovası.
 * - IPv4-mapped IPv6 (::ffff:1.2.3.4) → 1.2.3.4
 * - IPv6 → /64 öneki: tek istemci genellikle bütün bir /64'e sahiptir; tam adresle sınır atlatılabilirdi.
 */
export function normalizeIpForBucket(ip: string): string {
  let v = ip.trim().toLowerCase();
  if (v.startsWith("[")) v = v.slice(1, v.indexOf("]") > 0 ? v.indexOf("]") : undefined);
  const zone = v.indexOf("%");
  if (zone >= 0) v = v.slice(0, zone);
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(v);
  if (mapped) return mapped[1];
  if (!v.includes(":")) return v;
  const groups = expandIpv6(v);
  if (!groups) return v;
  return `${groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

function expandIpv6(v: string): string[] | null {
  if (!/^[0-9a-f:.]+$/.test(v)) return null;
  const halves = v.split("::");
  if (halves.length > 2) return null;
  const toGroups = (s: string) => (s ? s.split(":") : []);
  const head = toGroups(halves[0]);
  const tail = halves.length === 2 ? toGroups(halves[1]) : [];
  const last = (tail.length ? tail : head).at(-1);
  const v4extra = last && last.includes(".") ? 1 : 0;
  const missing = 8 - head.length - tail.length - v4extra;
  if (halves.length === 1 && missing !== 0) return null;
  if (missing < 0) return null;
  const groups = [...head, ...Array(halves.length === 2 ? missing : 0).fill("0"), ...tail];
  if (groups.slice(0, 4).some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null;
  return groups.map((g) => (g.includes(".") ? g : g.padStart(4, "0")));
}

const DEV_SALT = "dev-only-ip-salt-do-not-use-in-production-0000";

/** Tuzlu SHA-256 (hex). Ham IP hiçbir yerde saklanmaz. */
export function hashIp(ip: string, salt?: string): string {
  let s = salt ?? getEnv().IP_HASH_SALT;
  if (!s) {
    if (process.env.NODE_ENV === "production") throw new Error("IP_HASH_SALT tanımlı değil");
    s = DEV_SALT;
  }
  return createHash("sha256").update(`${s}:${ip}`).digest("hex");
}

/** Kişisel tanımlayıcıları (telefon, e-posta) hız sınırı anahtarında ham kullanmamak için. */
export function hashIdentifier(kind: string, value: string): string {
  return hashIp(`${kind}:${value.trim().toLowerCase()}`);
}
