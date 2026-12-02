import Link from "next/link";
import type { CSSProperties } from "react";
import type { PublicSettings } from "@/server/queries/types";
import { buttonClass } from "@/components/ui/button";
import { ArrowRightIcon, TargetIcon } from "@/components/ui/icons";
import { DEFAULT_HERO_STATS, HERO_DEFAULTS } from "@/content/site";
import { MediaImage } from "../media";
import { Container, Eyebrow } from "../section";

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/**
 * Kurumsal açılış (2026-12-02): kişi değil salon ön planda. Arkada geniş görsel (panelden "Hero görseli"),
 * soldan koyu geçiş; solda başlık + açıklama + CTA, altta ince çizgiyle ayrılmış sade istatistikler.
 * settings=null → iskelet (Suspense fallback) ile aynı düzen (CLS yok).
 */
export function Hero({ settings }: { settings: PublicSettings | null }) {
  const title = settings?.heroTitle?.trim() || HERO_DEFAULTS.title;
  const tagline = settings?.heroSubtitle?.trim() || HERO_DEFAULTS.tagline;
  const stats = (settings?.heroStats?.length ? settings.heroStats : DEFAULT_HERO_STATS).slice(0, 3);
  const image = settings?.heroImage ?? null;
  const video = !image ? (settings?.heroVideo ?? null) : null;

  return (
    <section aria-labelledby="hero-title" className="bg-hero relative isolate flex min-h-[88svh] flex-col justify-end overflow-hidden pt-28 pb-14 sm:pt-36 sm:pb-20">
      {image ? (
        <MediaImage
          media={image}
          priority
          sizes="100vw"
          className="absolute inset-0 -z-20 size-full object-cover object-center"
        />
      ) : video ? (
        <video
          aria-hidden="true"
          className="absolute inset-0 -z-20 size-full object-cover"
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
      {/* Okunabilirlik: soldan ve alttan koyu geçiş */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-ink-950 via-ink-950/85 to-ink-950/25" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-ink-950 to-transparent" />

      <Container>
        <Eyebrow className="dg-rise">{HERO_DEFAULTS.eyebrow}</Eyebrow>
        <h1 id="hero-title" className="dg-rise mt-5 max-w-3xl font-display text-4xl text-balance text-white sm:text-5xl lg:text-6xl" style={d(60)}>
          {title}
        </h1>
        <p className="dg-rise mt-6 max-w-xl text-base leading-relaxed text-ink-200 sm:text-lg" style={d(140)}>
          {tagline}
        </p>
        <div className="dg-rise mt-8 flex flex-wrap gap-3" style={d(200)}>
          <Link href="/ucretsiz-deneme" className={buttonClass("primary", "lg")}>
            Ücretsiz deneme
            <ArrowRightIcon size={18} />
          </Link>
          <Link href="/program-testi" className={buttonClass("outline", "lg", "text-white")}>
            <TargetIcon size={18} />
            Sana uygun programı bul
          </Link>
        </div>

        <dl className="dg-rise mt-14 grid max-w-2xl grid-cols-3 gap-6 border-t border-white/10 pt-8" style={d(280)}>
          {stats.map((s) => (
            <div key={s.label}>
              <dt className="text-xs font-medium tracking-wide text-ink-400 uppercase sm:text-sm sm:normal-case sm:tracking-normal">{s.label}</dt>
              <dd className="mt-1 font-display text-2xl text-white sm:text-3xl">{s.value}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
