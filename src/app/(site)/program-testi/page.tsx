import type { Metadata } from "next";
import Link from "next/link";
import { Container, Eyebrow } from "@/components/site/section";
import { QuizWizard } from "@/components/site/quiz/quiz-wizard";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Sana Uygun Program Testi",
  description: "6 soruda hedefine, seviyene ve zamanına uygun antrenman programını bul. Kişisel veri istemeden anında sonuç — Demirezen Gym, Atakum / Samsun.",
  alternates: { canonical: "/program-testi" },
};

export default function QuizPage() {
  return (
    <section className="bg-hero relative min-h-[100svh] overflow-hidden pt-28 pb-24 sm:pt-36">
      <Container>
        <div className="mx-auto mb-12 max-w-3xl">
          <Eyebrow>Program testi · 6 soru · 1 dakika</Eyebrow>
          <h1 className="mt-4 font-display text-[clamp(2.75rem,8vw,5.5rem)] text-balance">
            Sana uygun <span className="text-red-600">programı</span> bul
          </h1>
          <p className="mt-4 text-ink-200">Kişisel bilgi istemiyoruz. Cevaplarına göre haftalık planın ve sana uyan seçenekler anında hazır.</p>
        </div>
        <QuizWizard />
        <noscript>
          <p className="mx-auto mt-8 max-w-3xl text-ink-200">
            Test için JavaScript gerekiyor. Dilersen{" "}
            <Link href="/ucretsiz-deneme" className={buttonClass("ghost", "sm", "underline")}>
              ücretsiz deneme formunu
            </Link>{" "}
            doldurabilirsin.
          </p>
        </noscript>
      </Container>
    </section>
  );
}
