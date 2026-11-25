import { randomInt } from "node:crypto";

// Arkadaşını getir kodu: büyük harf + rakam; karışabilen karakterler (0/O, 1/I/L) yok.
export const REFERRAL_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const REFERRAL_CODE_LENGTH = 6;

export function generateReferralCode(length = REFERRAL_CODE_LENGTH): string {
  return Array.from({ length }, () => REFERRAL_ALPHABET[randomInt(REFERRAL_ALPHABET.length)]).join("");
}

export function isReferralCodeShape(code: string): boolean {
  return new RegExp(`^[${REFERRAL_ALPHABET}]{6,8}$`).test(code);
}
