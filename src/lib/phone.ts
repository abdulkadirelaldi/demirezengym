// Türkiye cep telefonu yardımcıları — saf fonksiyonlar (istemci ve sunucuda kullanılabilir).

/**
 * TR cep numarasını E.164'e (+905XXXXXXXXX) çevirir; cep değilse veya geçersizse null.
 * Kabul edilen örnekler: "0532 123 45 67", "+90 (532) 123-4567", "5321234567", "905321234567", "0090 532 …".
 */
export function normalizeTrMobile(input: string | null | undefined): string | null {
  if (typeof input !== "string" || input.length > 40) return null;
  if (/[^\d\s()+\-.]/.test(input)) return null;
  let digits = input.trim();
  const hasPlus = digits.startsWith("+");
  digits = digits.replace(/\D/g, "");
  if (hasPlus) {
    if (!digits.startsWith("90")) return null; // yalnızca Türkiye
    digits = digits.slice(2);
  } else if (digits.startsWith("0090")) {
    digits = digits.slice(4);
  } else if (digits.startsWith("90") && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }
  // 10 haneli ulusal cep numarası: 5XX XXX XX XX
  if (!/^5\d{9}$/.test(digits)) return null;
  return `+90${digits}`;
}

/** "+905321234567" → "0532 123 45 67" */
export function formatTrMobile(e164: string): string {
  const m = /^\+90(5\d{2})(\d{3})(\d{2})(\d{2})$/.exec(e164);
  if (!m) return e164;
  return `0${m[1]} ${m[2]} ${m[3]} ${m[4]}`;
}

/** wa.me için yalnızca rakam: "+905321234567" → "905321234567" */
export function waDigits(e164: string): string {
  return e164.replace(/\D/g, "");
}

/** WhatsApp hazır mesaj bağlantısı (https://wa.me/<no>?text=…) */
export function whatsappLink(e164: string, text: string): string {
  return `https://wa.me/${waDigits(e164)}?text=${encodeURIComponent(text)}`;
}
