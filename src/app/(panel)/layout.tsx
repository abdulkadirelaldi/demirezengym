import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: { default: "Yönetim Paneli", template: "%s | Demirezen Panel" },
  robots: { index: false, follow: false },
};

export default function PanelRootLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-ink-950 text-white">{children}</div>;
}
