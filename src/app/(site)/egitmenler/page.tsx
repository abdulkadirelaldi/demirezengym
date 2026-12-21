import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Suspense } from "react";
import { getPublishedTrainers } from "@/server/queries/public";
import { TrainerCard } from "@/components/site/cards";
import { Container, EmptyState, PageHero, Section } from "@/components/site/section";
import { HeroBackdrop } from "@/components/site/hero-backdrop";
import { CtaBand } from "@/components/site/cta-band";
import { cx } from "@/components/ui/cx";
import { ArrowUpRightIcon } from "@/components/ui/icons";
import { buttonClass } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = pageMetadata({
  title: "Kişisel Antrenör (PT) ve Eğitmenler – Atakum",
  description: "Demirezen Gym'in kişisel antrenör (PT) ve eğitmen kadrosu: tekniğini düzelten, programını kuran, ilerlemeni takip eden ekip. Atakum / Samsun.",
  path: "/egitmenler",
});

const FILL: Record<number, string> = { 1: "lg:col-span-3", 2: "min-[480px]:col-span-2", 3: "" };

async function List() {
  const trainers = await getPublishedTrainers();
  if (!trainers.length) {
    return (
      <EmptyState title="Ekip tanıtımı yakında" action={<Link href="/ucretsiz-deneme" className={buttonClass("primary", "md")}>Deneme gününde tanış</Link>}>
        Eğitmenlerimizin profilleri hazırlanıyor. Ücretsiz deneme gününde ekiple yüz yüze tanışabilirsin.
      </EmptyState>
    );
  }
  return (
    <ul className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 lg:grid-cols-4">
      {trainers.map((t) => (
        <li key={t.id}>
          <TrainerCard trainer={t} level={2} />
        </li>
      ))}
      {/* Ekip tamamlanana kadar satırdaki boşluğu dolduran karo */}
      {trainers.length < 4 ? (
        <li className={cx(FILL[trainers.length])}>
          <Link href="/ucretsiz-deneme" className="group flex h-full min-h-72 flex-col justify-end bg-red-600 p-6 text-white transition-colors hover:bg-red-700 sm:p-8">
            <span className="font-script text-3xl sm:text-4xl">İlk antrenmanda</span>
            <span className="mt-1 font-display text-4xl sm:text-5xl">Yüz yüze tanış</span>
            <ArrowUpRightIcon size={26} className="mt-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
          </Link>
        </li>
      ) : null}
    </ul>
  );
}

export default function TrainersPage() {
  return (
    <>
      <PageHero eyebrow="Yanında bir ekip" title="Eğitmenler" backdrop={<HeroBackdrop slug="vucut-gelistirme" priority />} description="Tekniğini düzelten, yüklemeni planlayan, ilerlemeni takip eden eğitmenler." />
      <Section tone="light" dots className="pb-28! sm:pb-40!">
        <Container>
          <Suspense fallback={<Skeleton className="h-[30rem]" />}>
            <List />
          </Suspense>
        </Container>
      </Section>
      <CtaBand />
    </>
  );
}
