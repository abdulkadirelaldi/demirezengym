import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getPublishedPlans } from "@/server/queries/public";
import { PlanCard } from "@/components/site/plan-card";
import { Container, PageHero, Section } from "@/components/site/section";
import { FaqList } from "@/components/site/home/sections";
import { CtaBand } from "@/components/site/cta-band";
import { buttonClass } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Paketler ve Üyelik",
  description: "Demirezen Gym üyelik paketleri: aylık, 3 aylık, 6 aylık, yıllık ve PT seans paketleri. Atakum / Samsun.",
  alternates: { canonical: "/paketler" },
};

const PLAN_FAQ = [
  { id: "p1", question: "Ödemeyi nasıl yapıyorum?", answer: "Site üzerinden ödeme alınmaz. Paketini seçip talep bırakırsan seni ararız; ödeme ve kayıt salonda yapılır." },
  { id: "p2", question: "Üyeliğimi dondurabilir miyim?", answer: "Dondurma koşulları pakete göre değişir. Ayrıntılar için salonla görüşebilirsin." },
  { id: "p3", question: "Önce denemek istiyorum.", answer: "Elbette. Ücretsiz deneme günü için formu doldurman yeterli." },
];

async function List() {
  const plans = await getPublishedPlans();
  if (!plans.length) {
    return (
      <div className="mx-auto max-w-2xl rounded-card border border-ink-200 bg-white p-10 text-center">
        <p className="font-display text-4xl">Fiyat için arayın</p>
        <p className="mt-4 text-ink-700">Güncel paketler yakında burada listelenecek. Şimdilik bilgi almak için deneme formunu doldurabilir ya da bizi arayabilirsin.</p>
        <Link href="/ucretsiz-deneme" className={buttonClass("primary", "lg", "mt-7")}>
          Bilgi al
        </Link>
      </div>
    );
  }
  return (
    <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 lg:items-stretch">
      {plans.map((p) => (
        <li key={p.id}>
          <PlanCard plan={p} level={2} />
        </li>
      ))}
    </ul>
  );
}

export default function PlansPage() {
  return (
    <>
      <PageHero eyebrow="Paketler" title={<>Sana uyan <span className="text-red-600">üyelik</span></>} description="Ödeme salonda yapılır. Paketini seç, bilgilerini bırak; başlangıcı birlikte planlayalım." />
      <Section tone="light">
        <Container>
          <Suspense fallback={<Skeleton className="h-[32rem]" />}>
            <List />
          </Suspense>
          <p className="mt-10 text-center text-sm text-ink-700">Hangisinin sana uygun olduğundan emin değil misin? <Link href="/program-testi" className="font-semibold text-red-700 underline underline-offset-4">Program testini çöz</Link>.</p>
        </Container>
      </Section>
      <Section tone="dark">
        <Container className="max-w-4xl">
          <h2 className="mb-8 font-display text-4xl">Sık sorulanlar</h2>
          <FaqList faqs={PLAN_FAQ} />
        </Container>
      </Section>
      <CtaBand />
    </>
  );
}
