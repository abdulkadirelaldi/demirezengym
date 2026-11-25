import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";
import { PRIVACY_TEXT } from "@/content/legal";

export const metadata: Metadata = {
  title: "Gizlilik Politikası",
  description: "Demirezen Gym web sitesi ve üye portalı gizlilik politikası.",
  alternates: { canonical: "/gizlilik-politikasi" },
};

export default function Page() {
  return <LegalPage title="Gizlilik Politikası" path="/gizlilik-politikasi" content={PRIVACY_TEXT} />;
}
