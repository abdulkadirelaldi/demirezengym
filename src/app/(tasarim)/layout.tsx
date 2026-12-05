import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Kaushan_Script, Plus_Jakarta_Sans } from "next/font/google";

// Tasarım seçenekleri (2026-12-05): müşteriye sunulacak 3 ana sayfa önerisi. Ana sitenin kabuğu (header/footer) yok.
// Fontlar yalnızca bu bölümde yüklenir; seçilen tasarım sonra tüm siteye uygulanacak.
const script = Kaushan_Script({ variable: "--font-script", subsets: ["latin", "latin-ext"], weight: "400", display: "swap", preload: false });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin", "latin-ext"], display: "swap", preload: false });

export const metadata: Metadata = {
  title: { default: "Tasarım seçenekleri", template: "%s · Demirezen Gym tasarım seçenekleri" },
  robots: { index: false, follow: false },
};

export default function TasarimLayout({ children }: { children: ReactNode }) {
  return <div className={`${script.variable} ${jakarta.variable}`}>{children}</div>;
}
