import type { Metadata } from "next";
import { Container, PageHero, Section } from "@/components/site/section";
import { Calculators } from "@/components/site/calculators/calculators";
import { CtaBand } from "@/components/site/cta-band";

export const metadata: Metadata = {
  title: "Hesaplayıcılar: VKİ, Kalori, Makro, 1RM",
  description: "Vücut kitle indeksi, günlük kalori ve makro ihtiyacı (Mifflin-St Jeor) ve 1RM (maksimum tekrar) hesaplayıcıları. Ücretsiz, anında sonuç.",
  alternates: { canonical: "/hesaplayicilar" },
};

export default function CalculatorsPage() {
  return (
    <>
      <PageHero eyebrow="Ücretsiz araçlar" title={<>Rakamlarını <span className="text-red-600">bil</span></>} description="Değerlerini gir, sonucu anında gör. İstersen sonucu e-postana gönderelim." />
      <Section tone="darker" className="pt-10!">
        <Container>
          <Calculators />
          <p className="mt-10 max-w-3xl text-sm leading-relaxed text-ink-400">
            Hesaplamalar genel formüllere dayanır ve bilgilendirme amaçlıdır; tıbbi veya kişisel beslenme önerisi yerine geçmez. Sağlık durumun varsa uzmanına danış.
          </p>
        </Container>
      </Section>
      <CtaBand />
    </>
  );
}
