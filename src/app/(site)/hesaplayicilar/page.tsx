import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Container, PageHero, Section } from "@/components/site/section";
import { HeroBackdrop } from "@/components/site/hero-backdrop";
import { Calculators } from "@/components/site/calculators/calculators";
import { CtaBand } from "@/components/site/cta-band";

export const metadata: Metadata = pageMetadata({
  title: "VKİ, Kalori, Makro ve 1RM Hesaplama",
  description: "Vücut kitle indeksi, günlük kalori ve makro ihtiyacı (Mifflin-St Jeor) ve 1RM hesaplayıcıları. Ücretsiz, anında sonuç.",
  path: "/hesaplayicilar",
});

export default function CalculatorsPage() {
  return (
    <>
      <PageHero eyebrow="Ücretsiz araçlar" title="Rakamlarını bil" backdrop={<HeroBackdrop slug="sporcu-beslenmesi" priority />} description="Değerlerini gir, sonucu anında gör. İstersen sonucu e-postana gönderelim." />
      <Section tone="light" dots className="pb-28! sm:pb-40!">
        <Container>
          <Calculators />
          <p className="mt-10 max-w-3xl text-sm leading-relaxed text-ink-700">
            Hesaplamalar genel formüllere dayanır ve bilgilendirme amaçlıdır; tıbbi veya kişisel beslenme önerisi yerine geçmez. Sağlık durumun varsa uzmanına danış.
          </p>
        </Container>
      </Section>
      <CtaBand />
    </>
  );
}
