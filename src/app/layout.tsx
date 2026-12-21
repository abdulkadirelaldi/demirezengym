import type { Metadata, Viewport } from "next";
import { Anton, Inter } from "next/font/google";
import { KEYWORDS, SITE, siteUrl } from "@/content/site";
import "./globals.css";
import "@/components/ui/ui.css";

// Gövde Inter, public site başlıkları Anton (Atletik tasarım, 2026-12-20) → ikisi de önceden yüklenir.
// El yazısı font (Kaushan) yalnızca sitede: components/site/fonts.ts. adjustFontFallback (varsayılan) boyut-ayarlı yedek fontla kaymayı önler.
const heading = Anton({ variable: "--font-heading", subsets: ["latin", "latin-ext"], weight: "400", display: "swap", preload: true, adjustFontFallback: true });
const body = Inter({ variable: "--font-body", subsets: ["latin", "latin-ext"], display: "swap", preload: true, adjustFontFallback: true });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: SITE.title, template: "%s | Demirezen Gym" },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: KEYWORDS,
  openGraph: {
    type: "website",
    locale: SITE.locale,
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
  },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
  // Arama motoru sahiplik doğrulaması: kodlar sunucu .env'inden (yoksa etiket basılmaz)
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.YANDEX_VERIFICATION ? { yandex: process.env.YANDEX_VERIFICATION } : {}),
    ...(process.env.BING_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_VERIFICATION } } : {}),
  },
};

export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${heading.variable} ${body.variable} h-full`}>
      <body className="flex min-h-full flex-col overflow-x-clip">{children}</body>
    </html>
  );
}
