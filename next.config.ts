import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/*
 * İçerik Güvenlik Politikası (CSP).
 * Nonce kullanılmaz: nonce her sayfanın istek anında render edilmesini gerektirir ve
 * cacheComponents/PPR statik kabuklarıyla uyumsuzdur (Next CSP rehberi). Bunun yerine:
 * - script-src 'self' 'unsafe-inline': Next'in statik kabuğa gömdüğü satır içi önyükleme
 *   betikleri için zorunlu. JSON-LD (<script type="application/ld+json">) zaten çalıştırılmaz.
 *   XSS yüzeyi: React kaçışlaması + markdown'da ham HTML kapalı + harici betik kaynağı yok.
 * - Diğer her şey 'self' ile sınırlı; çerçeveleme, object, base-uri, form-action kapalı.
 * - Harita gömülecekse frame-src'e https://www.google.com eklenmeli.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "frame-src 'self'",
  "media-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=(), interest-cohort=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
