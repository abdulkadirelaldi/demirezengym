import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getPublishedTrainers } from "@/server/queries/public";
import { TrainerCard } from "@/components/site/cards";
import { Container, EmptyState, PageHero, Section } from "@/components/site/section";
import { CtaBand } from "@/components/site/cta-band";
import { buttonClass } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Eğitmenler",
  description: "Demirezen Gym kişisel antrenör (PT) ve eğitmen kadrosu — Atakum / Samsun.",
  alternates: { canonical: "/egitmenler" },
};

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
    </ul>
  );
}

export default function TrainersPage() {
  return (
    <>
      <PageHero eyebrow="Eğitmenler" title={<>Yanında <span className="text-red-600">bir ekip</span></>} description="Tekniğini düzelten, yüklemeni planlayan, ilerlemeni takip eden eğitmenler." />
      <Section tone="dark" className="pt-8!">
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
