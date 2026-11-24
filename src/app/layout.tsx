import type { Metadata, Viewport } from "next";
import { Anton, Inter } from "next/font/google";
import "./globals.css";

// Not: Frontend ajanı bu dosyayı sahiplenir (metadata, JSON-LD vb. burada genişletilir).
const heading = Anton({ variable: "--font-heading", subsets: ["latin", "latin-ext"], weight: "400", display: "swap" });
const body = Inter({ variable: "--font-body", subsets: ["latin", "latin-ext"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: { default: "Demirezen Gym | Atakum Samsun Spor Salonu", template: "%s | Demirezen Gym" },
};

export const viewport: Viewport = { themeColor: "#070707" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${heading.variable} ${body.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
