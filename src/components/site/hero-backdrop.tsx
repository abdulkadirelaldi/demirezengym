import { Suspense } from "react";
import { getPublishedServices } from "@/server/queries/public";
import { cx } from "@/components/ui/cx";
import { MediaImage } from "./media";

async function Photo({ slug, className }: { slug: string; className?: string }) {
  const cover = (await getPublishedServices()).find((s) => s.slug === slug)?.cover;
  return cover ? <MediaImage media={cover} alt="" sizes="100vw" className={cx("photo-bw absolute inset-0 -z-20 size-full object-cover", className)} /> : null;
}

/** Siyah bölümlerin arkasında, hizmet kapaklarından alınan soluk siyah-beyaz fotoğraf (dekoratif). Görsel yoksa düz siyah kalır. */
export function HeroBackdrop({ slug, className }: { slug: string; className?: string }) {
  return (
    <>
      <Suspense fallback={null}>
        <Photo slug={slug} className={className} />
      </Suspense>
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-ink-950 via-ink-950/80 to-ink-950/40" />
    </>
  );
}
