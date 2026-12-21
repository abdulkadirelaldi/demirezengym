import Link from "next/link";
import type { CSSProperties } from "react";
import type { PublicSettings } from "@/server/queries/types";
import { buttonClass } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";
import { ArrowUpRightIcon } from "@/components/ui/icons";
import { HERO_DEFAULTS } from "@/content/site";
import { Brush } from "../brush";
import { MediaImage } from "../media";
import { Container } from "../section";

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/**
 * Atletik açılış (2026-12-20): siyah-beyaz fotoğraf, iki satır el yazısı + dev Anton başlık, altta fırça kenar.
 * Başlık, slogan ve görsel panelden gelir. settings=null → iskelet (Suspense fallback) aynı düzen (CLS yok).
 */
export function Hero({ settings }: { settings: PublicSettings | null }) {
  const title = settings?.heroTitle?.trim() || HERO_DEFAULTS.title;
  const tagline = settings?.heroSubtitle?.trim() || HERO_DEFAULTS.tagline;
  const image = settings?.heroImage ?? null;
  const video = !image ? (settings?.heroVideo ?? null) : null;
  // "her gün daha" satırı yalnızca tasarımdaki başlıkla cümle kurar; panelden başka başlık yazılırsa tek satır kalır.
  const [first, second] = HERO_DEFAULTS.script;
  const long = title.length > 22;

  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-ink-950 pt-32 pb-28 text-white sm:pt-48 sm:pb-40">
      {image ? (
        <MediaImage media={image} alt="" priority sizes="100vw" className="photo-bw absolute inset-0 -z-20 size-full object-cover" />
      ) : video ? (
        <video
          aria-hidden="true"
          className="photo-bw absolute inset-0 -z-20 size-full object-cover"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={video.posterUrl?.startsWith("/media/") ? video.posterUrl : undefined}
        >
          <source src={video.url} type={video.mimeType} />
        </video>
      ) : null}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-ink-950 via-ink-950/70 to-ink-950/20" />

      <Container>
        <p className="dg-rise mb-4 text-xs font-bold tracking-[0.25em] text-ink-200 uppercase">Atakum · Samsun spor salonu</p>
        <p className="dg-rise font-script text-4xl sm:text-6xl">
          {first}
          {title === HERO_DEFAULTS.title ? <span className="block text-red-600">{second}</span> : null}
        </p>
        <h1
          id="hero-title"
          className={cx("dg-rise mt-3 font-display", long ? "max-w-3xl text-5xl text-balance sm:text-7xl" : "max-w-[10ch] text-6xl sm:text-8xl")}
          style={d(60)}
        >
          {title}
        </h1>
        <p className="dg-rise mt-6 max-w-md leading-relaxed text-ink-200" style={d(140)}>
          {tagline}
        </p>
        <div className="dg-rise mt-8 flex flex-wrap gap-3" style={d(200)}>
          <Link href="/ucretsiz-deneme" className={buttonClass("primary", "lg")}>
            Hemen başla <ArrowUpRightIcon size={18} />
          </Link>
          <Link href="/program-testi" className={buttonClass("outline", "lg", "text-white")}>
            Programını bul
          </Link>
        </div>
      </Container>
      <Brush edge="bottom" />
    </section>
  );
}
