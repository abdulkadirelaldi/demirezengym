import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/*
 * İçerik Güvenlik Politikası (CSP). Güvenlik ajanının sahipliğinde — gerekçeler: docs/security/audit-2026-11.md
 * Nonce kullanılmaz: nonce her sayfanın istek anında render edilmesini gerektirir ve
 * cacheComponents/PPR statik kabuklarıyla uyumsuzdur (Next CSP rehberi). Bunun yerine:
 * - script-src 'self' 'unsafe-inline': Next'in statik kabuğa gömdüğü satır içi önyükleme
 *   betikleri için zorunlu. JSON-LD (<script type="application/ld+json">) zaten çalıştırılmaz ve
 *   `<` kaçışlıdır. XSS yüzeyi: React kaçışlaması + markdown'da ham HTML kapalı + harici betik kaynağı yok.
 * - img-src: data: (küçük satır içi SVG/yer tutucular) + blob: (yükleme öncesi yerel önizleme —
 *   URL.createObjectURL). Harici görsel kaynağı YOK: tüm görseller /media üzerinden.
 * - media-src 'self': videolar yalnızca /media/... (aynı köken, Range destekli) — harici video yok.
 * - frame-src: yalnızca Google Haritalar gömmesi (https://www.google.com/maps/embed?...). 'self' bile
 *   gerekmez: site kendini çerçevelemez.
 * - Diğer her şey 'self' ile sınırlı; object, base-uri, form-action ve çerçevelenme kapalı.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "frame-src https://www.google.com",
  "media-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

/*
 * Bütün yanıtlara (sayfalar, route handler'lar, /media, /uye/foto) eklenir. Cache-Control BURADA
 * verilmez: /media (public, immutable), /uye/foto ve /panel/api (private, no-store) ile panel/üye
 * sayfaları (proxy.ts: private, no-store) kendi değerini koyar; çakışma olmaz.
 * X-Content-Type-Options route handler'larda da aynı değerle ("nosniff") yazılır — tekrar zararsız.
 */
const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // preload YOK: alan adını tarayıcı ön-yükleme listesine kalıcı yazdırır; önce birkaç ay sorunsuz çalışmalı.
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: {
      /*
       * Varsayılan 1 MB. Üye ilerleme fotoğrafı ≤ 8 MB (lib/file-type LIMITS.memberPhoto) server action
       * ile gelir; multipart sınır/başlık payı için 1 MB pay → 9 MB. Panel görsel/video yüklemesi server
       * action KULLANMAZ (/panel/api/media akışla diske yazar), bu sınırdan etkilenmez.
       * Not: Sınır tüm server action'lar için geçerlidir (public formlar dahil); anonim büyük gövdelerin
       * önü nginx client_max_body_size ile kesilir (deploy/sunucu, bkz. audit raporu).
       * proxy.ts eşleşen yollarda gövdeyi belleğe alır; varsayılan proxyClientMaxBodySize 10 MB > 9 MB,
       * yani /uye/ilerleme'ye gelen fotoğraf gövdesi proxy'de KESİLMEZ. Bu değer 10 MB'ı aşarsa
       * experimental.proxyClientMaxBodySize de en az aynı değere çekilmelidir.
       */
      bodySizeLimit: "9mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Tek kullanımlık token URL YOLUNDA: hiçbir isteğe (aynı köken dahil) Referer olarak gitmesin.
      // Aynı anahtarda son kural kazanır (Next headers rehberi) → genel kuralın ARDINDAN gelmeli.
      { source: "/uye/davet/:token", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
      { source: "/uye/sifre-sifirla/:token", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
    ];
  },
};

export default nextConfig;
