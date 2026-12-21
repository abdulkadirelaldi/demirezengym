import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Suspense } from "react";
import { getPublishedServices } from "@/server/queries/public";
import { ServiceCard } from "@/components/site/cards";
import { Container, PageHero, Section } from "@/components/site/section";
import { HeroBackdrop } from "@/components/site/hero-backdrop";
import { CtaBand } from "@/components/site/cta-band";
import { Skeleton } from "@/components/ui/skeleton";
import { SERVICE_NAMES } from "@/content/site";
import { ArrowUpRightIcon, DumbbellIcon } from "@/components/ui/icons";

export const metadata: Metadata = pageMetadata({
  title: "Fitness, Pilates ve PT Hizmetleri – Atakum",
  description: "Atakum / Samsun'da fitness, vücut geliştirme, reformer pilates, crossfit, müsabaka hazırlığı, fizyoterapi ve sporcu beslenmesi tek salonda.",
  path: "/hizmetler",
});

async function List() {
  const services = await getPublishedServices();
  if (!services.length) {
    return (
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SERVICE_NAMES.map((n) => (
          <li key={n} className="flex items-center gap-3 border-2 border-ink-950 bg-white p-5 font-display text-xl">
            <span className="inline-flex size-10 items-center justify-center bg-red-600 text-white">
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
      {services.map((s) => (
        <li key={s.id}>
          <ServiceCard service={s} level={2} detailed />
        </li>
      ))}
      {/* Son satırdaki boşluğu dolduran yönlendirme karosu */}
      {services.length % 3 !== 0 ? (
        <li className={services.length % 3 === 1 ? "lg:col-span-2" : undefined}>
          <Link href="/program-testi" className="group flex h-full min-h-72 flex-col justify-end bg-red-600 p-6 text-white transition-colors hover:bg-red-700 sm:p-8">
            <span className="font-script text-3xl sm:text-4xl">Hangisi sana göre?</span>
            <span className="mt-1 font-display text-4xl sm:text-5xl">6 soruda bul</span>
            <ArrowUpRightIcon size={26} className="mt-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
          </Link>
        </li>
      ) : null}
    </ul>
  );
}

export default function ServicesPage() {
  return (
    <>
      <PageHero eyebrow="Hedefine göre" title="Hizmetler" backdrop={<HeroBackdrop slug="vucut-gelistirme" priority />} description="Hedefine göre seç; hangisinin sana uygun olduğundan emin değilsen program testi seni doğru yere yönlendirir." />
      <Section tone="light" dots>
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
