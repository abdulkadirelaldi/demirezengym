import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getPublishedTransformations } from "@/server/queries/public";
import { Container, EmptyState, PageHero, Section } from "@/components/site/section";
import { HeroBackdrop } from "@/components/site/hero-backdrop";
import { TransformationsGallery } from "@/components/site/transformations-gallery";
import { CtaBand } from "@/components/site/cta-band";
import { buttonClass } from "@/components/ui/button";
import { InfoIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Dönüşümler",
  description: "Demirezen Gym üyelerinin izinle paylaşılan önce/sonra dönüşüm hikâyeleri. Sonuçlar kişiden kişiye değişir.",
  alternates: { canonical: "/donusumler" },
};

async function Gallery() {
  const items = await getPublishedTransformations();
  if (!items.length) {
    return (
      <EmptyState title="Hikâyeler hazırlanıyor" action={<Link href="/program-testi" className={buttonClass("primary", "md")}>Kendi hikâyeni başlat</Link>}>
        Üyelerimizin onayıyla paylaşılacak dönüşüm hikâyeleri yakında burada.
      </EmptyState>
    );
  }
  return <TransformationsGallery items={items} />;
}

export default function TransformationsPage() {
  return (
    <>
      <PageHero eyebrow="Emek görünür" title="Dönüşümler" backdrop={<HeroBackdrop slug="vucut-gelistirme" />} description="Kaydırıcıyı sürükle ya da ok tuşlarıyla önce ve sonrayı karşılaştır.">
        <p className="mt-6 inline-flex items-start gap-2 border-l-4 border-red-600 bg-ink-900/80 px-4 py-3 text-sm text-ink-200">
          <InfoIcon size={18} className="mt-0.5 shrink-0 text-red-500" />
          Görseller üyelerimizin açık onayıyla paylaşılmıştır. Sonuçlar kişiden kişiye değişir.
        </p>
      </PageHero>
      <Section tone="light" dots className="pb-28! sm:pb-40!">
        <Container>
          <Suspense fallback={<Skeleton className="h-[40rem]" />}>
            <Gallery />
          </Suspense>
        </Container>
      </Section>
      <CtaBand script="Sıradaki" title="Hikâye senin" />
    </>
  );
}
