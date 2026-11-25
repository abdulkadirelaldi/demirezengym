import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";
import { COOKIE_TEXT } from "@/content/legal";

export const metadata: Metadata = {
  title: "Çerez Politikası",
  description: "Demirezen Gym web sitesinde kullanılan çerezler.",
  alternates: { canonical: "/cerez-politikasi" },
};

export default function Page() {
  return <LegalPage title="Çerez Politikası" path="/cerez-politikasi" content={COOKIE_TEXT} />;
}
