import type { Metadata, Viewport } from "next";
import { Anton, Inter } from "next/font/google";
import { KEYWORDS, SITE, siteUrl } from "@/content/site";
import "./globals.css";
import "@/components/ui/ui.css";

// LCP: başlık/logo fontu (Anton) önceden yüklenir; gövde fontu (Inter, değişken ve büyük) preload edilmez — bant
// genişliği kritik yolda Anton'a kalır. adjustFontFallback (varsayılan) boyut-ayarlı yedek fontla kaymayı önler.
const heading = Anton({ variable: "--font-heading", subsets: ["latin", "latin-ext"], weight: "400", display: "swap", preload: true, adjustFontFallback: true });
const body = Inter({ variable: "--font-body", subsets: ["latin", "latin-ext"], display: "swap", preload: false, adjustFontFallback: true });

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
};

export const viewport: Viewport = { themeColor: "#070707", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${heading.variable} ${body.variable} h-full`}>
      <body className="flex min-h-full flex-col overflow-x-clip">{children}</body>
    </html>
  );
}
