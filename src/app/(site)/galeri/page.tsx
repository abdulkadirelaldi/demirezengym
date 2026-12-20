import type { Metadata } from "next";
import { Suspense } from "react";
import { getGalleryItems } from "@/server/queries/public";
import { Container, EmptyState, PageHero, Section } from "@/components/site/section";
import { HeroBackdrop } from "@/components/site/hero-backdrop";
import { MediaImage, MediaVideo } from "@/components/site/media";
import { CtaBand } from "@/components/site/cta-band";
import { Skeleton } from "@/components/ui/skeleton";
import { SITE } from "@/content/site";
import { InstagramIcon } from "@/components/ui/icons";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Galeri",
  description: "Demirezen Gym salonundan kareler — ekipman, antrenman alanları ve reformer pilates stüdyosu.",
  alternates: { canonical: "/galeri" },
};

async function Grid() {
  const items = await getGalleryItems();
  if (!items.length) {
    return (
      <EmptyState
        title="Kareler yolda"
        action={
          <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "md")}>
            <InstagramIcon size={18} /> {SITE.instagramHandle}
          </a>
        }
      >
        Salondan fotoğraflar çok yakında burada. O zamana kadar Instagram&apos;da bize göz atabilirsin.
      </EmptyState>
    );
  }
  return (
    <ul className="columns-1 gap-4 sm:columns-2 lg:columns-3 [&>li]:mb-4">
      {items.map((g) => (
        <li key={g.id} className="break-inside-avoid">
          <figure className="overflow-hidden bg-ink-950">
            {g.media.kind === "VIDEO" ? (
              <MediaVideo media={g.media} className="w-full" />
            ) : (
              <MediaImage media={g.media} sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" className="h-auto w-full" />
            )}
            {g.caption ? <figcaption className="px-4 py-3 text-sm text-ink-200">{g.caption}</figcaption> : null}
          </figure>
        </li>
      ))}
    </ul>
  );
}

export default function GalleryPage() {
  return (
    <>
      <PageHero eyebrow="Salondan" title="Kareler" backdrop={<HeroBackdrop slug="fitness" />} />
      <Section tone="light" dots className="pb-28! sm:pb-40!">
        <Container>
          <Suspense fallback={<Skeleton className="h-[40rem]" />}>
            <Grid />
          </Suspense>
        </Container>
      </Section>
      <CtaBand />
    </>
  );
}
