import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getPublishedTransformations } from "@/server/queries/public";
import { Container, EmptyState, PageHero, Section } from "@/components/site/section";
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
      <PageHero eyebrow="Dönüşümler" title={<>Emek, <span className="text-red-600">görünür</span></>} description="Kaydırıcıyı sürükle ya da ok tuşlarıyla önce ve sonrayı karşılaştır.">
        <p className="mt-6 inline-flex items-start gap-2 rounded-xl border border-ink-700 bg-ink-900/70 px-4 py-3 text-sm text-ink-200">
          <InfoIcon size={18} className="mt-0.5 shrink-0 text-red-500" />
          Görseller üyelerimizin açık onayıyla paylaşılmıştır. Sonuçlar kişiden kişiye değişir.
        </p>
      </PageHero>
      <Section tone="dark" className="pt-6!">
        <Container>
          <Suspense fallback={<Skeleton className="h-[40rem]" />}>
            <Gallery />
          </Suspense>
        </Container>
      </Section>
      <CtaBand title="Sıradaki hikâye senin" />
    </>
  );
}
