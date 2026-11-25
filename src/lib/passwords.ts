// Şifre kuralları — saf modül (istemcide de kullanılabilir).
export const MEMBER_PASSWORD_MIN = 8;
export const ADMIN_PASSWORD_MIN = 10;

/** Küçük yaygın şifre listesi (Türkçe yaygın şifreler dahil). Karşılaştırma küçük harfe çevrilerek yapılır. */
const COMMON = new Set([
  "12345678", "123456789", "1234567890", "123123123", "11111111", "00000000", "12341234", "87654321",
  "password", "password1", "password123", "passw0rd", "qwerty123", "qwertyui", "qwerty12", "qwertyuiop",
  "abc12345", "abcd1234", "asdf1234", "asdfghjk", "iloveyou", "sunshine", "princess", "football",
  "superman", "11223344", "1q2w3e4r", "1qaz2wsx", "zaq12wsx", "a1b2c3d4", "welcome1", "admin123",
  "sifre123", "şifre123", "sifresifre", "parola123", "parola12", "galatasaray", "fenerbahce", "besiktas",
  "trabzonspor", "samsunspor", "samsun55", "atakum55", "demirezen", "demirezengym", "gym12345",
  "fitness1", "fitness123", "istanbul", "ankara06", "turkiye1", "türkiye1", "ataturk1", "12qwaszx",
]);

export function isCommonPassword(pw: string): boolean {
  const v = pw.trim().toLocaleLowerCase("tr-TR");
  if (COMMON.has(v)) return true;
  // Tek karakterin tekrarı (aaaaaaaa) veya ardışık rakamlar
  if (/^(.)\1+$/.test(v)) return true;
  if ("01234567890123456789".includes(v) || "98765432109876543210".includes(v)) return true;
  return false;
}

/** Hata metni veya null (geçerli). */
export function memberPasswordProblem(pw: string): string | null {
  if (pw.length < MEMBER_PASSWORD_MIN) return `Şifre en az ${MEMBER_PASSWORD_MIN} karakter olmalı.`;
  if (pw.length > 128) return "Şifre en fazla 128 karakter olabilir.";
  if (isCommonPassword(pw)) return "Bu şifre çok yaygın ve kolay tahmin edilir. Lütfen başka bir şifre seç.";
  return null;
}
