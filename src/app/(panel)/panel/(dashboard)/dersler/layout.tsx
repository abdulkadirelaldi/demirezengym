import type { ReactNode } from "react";
import { SalonSoon } from "@/components/panel/salon-soon";
import { SALON_MODULE_ACTIVE } from "@/lib/features";

// Salon modülü kapalıyken bu bölümün sayfaları yerine bilgi kutusu (bkz. lib/features.ts).
export default function Layout({ children }: { children: ReactNode }) {
  return SALON_MODULE_ACTIVE ? children : <SalonSoon />;
}
