/**
 * Girişten sonra gidilecek yolu doğrular (open redirect önlemi).
 * Yalnızca verilen önek altındaki site içi yollara izin verir; şema, protokol-göreli (//),
 * ters eğik çizgi ve kontrol karakterleri içeren değerler reddedilir.
 */
export function safeNextPath(next: string | undefined | null, base: "/panel" | "/uye" = "/panel"): string {
  if (!next || next.length > 200) return base;
  const prefix = new RegExp(`^${base}(?:[/?#]|$)`);
  const login = new RegExp(`^${base}/giris(?:[/?#]|$)`);
  if (
    !prefix.test(next) ||
    next.startsWith("//") ||
    next.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(next) ||
    login.test(next)
  ) {
    return base;
  }
  return next;
}
