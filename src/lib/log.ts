/**
 * Loglara yazılabilecek güvenli hata özeti. Prisma doğrulama hataları gibi bazı hata
 * mesajları sorgu argümanlarını (ad, telefon, e-posta, not…) içerebilir; KVKK gereği
 * loglara yalnızca hata adı ve kodu yazılır.
 */
export function safeErrorInfo(err: unknown): string {
  if (err && typeof err === "object") {
    const name = "name" in err && typeof err.name === "string" ? err.name : "Error";
    const code = "code" in err && typeof err.code === "string" ? ` ${err.code}` : "";
    return `${name}${code}`;
  }
  return "bilinmiyor";
}

export function logError(scope: string, err: unknown): void {
  console.error(`[${scope}]`, safeErrorInfo(err));
}
