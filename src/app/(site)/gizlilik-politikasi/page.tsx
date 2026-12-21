import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { LegalPage } from "@/components/site/legal-page";
import { PRIVACY_TEXT } from "@/content/legal";

export const metadata: Metadata = pageMetadata({
  title: "Gizlilik Politikası",
  description: "Demirezen Gym web sitesi ve üye portalı gizlilik politikası: toplanan bilgiler, saklama süreleri, güvenlik ve iletişim yolları.",
  path: "/gizlilik-politikasi",
});

export default function Page() {
  return <LegalPage title="Gizlilik Politikası" path="/gizlilik-politikasi" content={PRIVACY_TEXT} />;
}
