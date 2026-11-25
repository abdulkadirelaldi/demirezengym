import type { Metadata } from "next";
import { Suspense } from "react";
import { getPublishedServices } from "@/server/queries/public";
import { ServiceCard } from "@/components/site/cards";
import { Container, PageHero, Section } from "@/components/site/section";
import { CtaBand } from "@/components/site/cta-band";
import { Skeleton } from "@/components/ui/skeleton";
import { SERVICE_NAMES } from "@/content/site";
import { DumbbellIcon } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "Hizmetler",
  description: "Atakum / Samsun'da fitness, vücut geliştirme, reformer pilates, crossfit, müsabaka hazırlığı, fizyoterapi ve sporcu beslenmesi.",
  alternates: { canonical: "/hizmetler" },
};

async function List() {
  const services = await getPublishedServices();
  if (!services.length) {
    return (
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SERVICE_NAMES.map((n) => (
          <li key={n} className="flex items-center gap-3 rounded-card border border-ink-200 bg-white p-5 font-display text-2xl">
            <span className="inline-flex size-10 items-center justify-center rounded-full bg-red-600 text-white">
              <DumbbellIcon size={18} />
            </span>
            {n}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((s, i) => (
        <li key={s.id}>
          <ServiceCard service={s} index={i} level={2} />
        </li>
      ))}
    </ul>
  );
}

export default function ServicesPage() {
  return (
    <>
      <PageHero eyebrow="Hizmetler" title={<>Yedi branş, <span className="text-red-600">tek salon</span></>} description="Hedefine göre seç; hangisinin sana uygun olduğundan emin değilsen program testi seni doğru yere yönlendirir." />
      <Section tone="light">
        <Container>
          <Suspense fallback={<Skeleton className="h-[36rem]" />}>
            <List />
          </Suspense>
        </Container>
      </Section>
      <CtaBand />
    </>
  );
}
