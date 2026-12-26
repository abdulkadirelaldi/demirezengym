import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { LegalPage } from "@/components/site/legal-page";
import { KVKK_TEXT } from "@/content/legal";

export const metadata: Metadata = pageMetadata({
  title: "KVKK Aydınlatma Metni",
  description: "Demirezen Gym kişisel verilerin korunması aydınlatma metni: hangi verileri, hangi amaçla işlediğimiz ve haklarını nasıl kullanacağın.",
  path: "/kvkk",
});

export default function Page() {
  return <LegalPage title="KVKK Aydınlatma Metni" path="/kvkk" content={KVKK_TEXT} />;
}
