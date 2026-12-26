import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Container, Eyebrow } from "@/components/site/section";
import { QuizWizard } from "@/components/site/quiz/quiz-wizard";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = pageMetadata({
  title: "Sana Uygun Antrenman Programı Testi",
  description: "6 soruda hedefine, seviyene ve zamanına uygun antrenman programını bul. Kişisel veri istemeden anında sonuç — Demirezen Gym, Atakum.",
  path: "/program-testi",
});

export default function QuizPage() {
  return (
    <section className="bg-hero relative min-h-[100svh] overflow-hidden pt-28 pb-24 sm:pt-36">
      <Container>
        <div className="mx-auto mb-12 max-w-3xl">
          <Eyebrow>6 soru, 1 dakika</Eyebrow>
          <h1 className="mt-1 font-display text-5xl text-balance sm:text-7xl">
            Sana uygun programı bul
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
