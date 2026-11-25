import type { Metadata } from "next";
import { ToastProvider } from "@/components/ui/toast";

// Üye alanı arama motorlarına kapalı (robots.ts'te de disallow).
export const metadata: Metadata = {
  title: { default: "Üye Portalı", template: "%s | Demirezen Gym Üye" },
  robots: { index: false, follow: false },
};

export default function MemberRootLayout({ children }: LayoutProps<"/uye">) {
  return <ToastProvider>{children}</ToastProvider>;
}
