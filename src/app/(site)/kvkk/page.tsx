import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";
import { KVKK_TEXT } from "@/content/legal";

export const metadata: Metadata = {
  title: "KVKK Aydınlatma Metni",
  description: "Demirezen Gym kişisel verilerin korunması aydınlatma metni.",
  alternates: { canonical: "/kvkk" },
};

export default function Page() {
  return <LegalPage title="KVKK Aydınlatma Metni" path="/kvkk" content={KVKK_TEXT} />;
}
