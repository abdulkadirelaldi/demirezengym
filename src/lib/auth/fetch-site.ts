import "server-only";
import { headers } from "next/headers";

/**
 * Server action'lar için ek CSRF katmanı (derinlemesine savunma).
 * Next, Origin başlığı VARSA kökeni zaten karşılaştırır; Origin YOKSA isteği uyarıyla kabul eder.
 * Modern tarayıcılar her POST'ta (JS'siz form gönderimi dahil) Origin gönderir; Origin'siz istekler
 * pratikte tarayıcı dışı istemcilerdir (CSRF vektörü değil). Yine de Origin'siz bir action isteği
 * tarayıcının Fetch Metadata'sında başka siteden geldiğini söylüyorsa (`Sec-Fetch-Site: cross-site`
 * / `same-site`) reddedilir. Sayfa render'larına (GET) dokunulmaz; yalnızca `Next-Action` başlıklı istekler.
 */
export async function assertSameSiteAction(): Promise<void> {
  let h: Headers;
  try {
    h = await headers();
  } catch {
    return; // istek bağlamı yok (betik/test)
  }
  if (!h.get("next-action")) return;
  if (h.get("origin")) return; // Next'in kendi Origin kontrolü geçerli
  const site = h.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    throw new Error("Geçersiz istek kaynağı.");
  }
}
