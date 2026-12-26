import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { LegalPage } from "@/components/site/legal-page";
import { COOKIE_TEXT } from "@/content/legal";

export const metadata: Metadata = pageMetadata({
  title: "Çerez Politikası",
  description: "Demirezen Gym web sitesinde kullanılan çerezler: yalnızca zorunlu oturum ve güvenlik çerezleri, reklam ya da izleme çerezi yok.",
  path: "/cerez-politikasi",
});

export default function Page() {
  return <LegalPage title="Çerez Politikası" path="/cerez-politikasi" content={COOKIE_TEXT} />;
}
