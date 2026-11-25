// TOTP (RFC 6238) yardımcıları — saf fonksiyonlar (DB'siz, test edilebilir).
import { randomInt } from "node:crypto";
import { Secret, TOTP } from "otpauth";
import QRCode from "qrcode";
import { sha256Hex } from "@/lib/crypto";

export const TOTP_PERIOD = 30;
export const TOTP_DIGITS = 6;
export const TOTP_ISSUER = "Demirezen Gym Panel";
export const RECOVERY_CODE_COUNT = 8;

function totp(secretBase32: string, label = "admin") {
  return new TOTP({
    issuer: TOTP_ISSUER,
    label,
    algorithm: "SHA1", // kimlik doğrulayıcı uygulamalarla en geniş uyumluluk
    digits: TOTP_DIGITS,
    period: TOTP_PERIOD,
    secret: Secret.fromBase32(secretBase32),
  });
}

/** 160 bit rastgele sır (base32). */
export function generateTotpSecret(): string {
  return new Secret({ size: 20 }).base32;
}

export function totpUri(secretBase32: string, accountLabel: string): string {
  return totp(secretBase32, accountLabel).toString();
}

export function currentStep(now = Date.now()): number {
  return Math.floor(now / 1000 / TOTP_PERIOD);
}

/** Kodu ±1 adım toleransla doğrular; geçerliyse kodun ait olduğu zaman ADIMINI döndürür. */
export function matchTotpStep(secretBase32: string, token: string, now = Date.now()): number | null {
  const clean = token.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(clean)) return null;
  const delta = totp(secretBase32).validate({ token: clean, timestamp: now, window: 1 });
  if (delta === null) return null;
  return currentStep(now) + delta;
}

export function generateTotpCode(secretBase32: string, now = Date.now()): string {
  return totp(secretBase32).generate({ timestamp: now });
}

/** Sunucuda SVG olarak QR (inline render edilir). */
export async function qrSvg(text: string): Promise<string> {
  return QRCode.toString(text, { type: "svg", errorCorrectionLevel: "M", margin: 1, color: { dark: "#070707", light: "#ffffff" } });
}

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // karışan karakterler yok

/** "xxxxx-xxxxx" biçiminde 8 kod (~49 bit entropi/kod). */
export function generateRecoveryCodes(count = RECOVERY_CODE_COUNT): string[] {
  return Array.from({ length: count }, () => {
    const chars = Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
    return `${chars.slice(0, 5)}-${chars.slice(5)}`;
  });
}

export function normalizeRecoveryCode(code: string): string {
  return code.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function hashRecoveryCode(code: string): string {
  return sha256Hex(`recovery:${normalizeRecoveryCode(code)}`);
}

export function looksLikeTotp(code: string): boolean {
  return /^\d{6}$/.test(code.replace(/\s+/g, ""));
}
