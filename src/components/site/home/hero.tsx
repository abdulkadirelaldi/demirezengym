import Link from "next/link";
import type { CSSProperties } from "react";
import type { PublicSettings } from "@/server/queries/types";
import { buttonClass } from "@/components/ui/button";
import { ArrowRightIcon, TargetIcon } from "@/components/ui/icons";
import { DEFAULT_HERO_STATS, HERO_DEFAULTS } from "@/content/site";
import { upperTr } from "../format";
import { AthleteSilhouette, MediaImage } from "../media";

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/**
 * Volta düzeni: ekranı boydan boya kaplayan dev başlık, önünde dekupe sporcu, köşelerde ince bilgi satırları,
 * sol altta italik vurgu + pill CTA'lar, sağ altta cam istatistik kartı.
 * settings=null → iskelet (Suspense fallback) ile aynı düzen (CLS yok).
 */
export function Hero({ settings }: { settings: PublicSettings | null }) {
  const title = upperTr(settings?.heroTitle?.trim() || HERO_DEFAULTS.title);
  const tagline = settings?.heroSubtitle?.trim() || HERO_DEFAULTS.tagline;
  const stats = (settings?.heroStats?.length ? settings.heroStats : DEFAULT_HERO_STATS).slice(0, 3);
  const image = settings?.heroImage ?? null;
  const video = !image ? (settings?.heroVideo ?? null) : null;
  // Uzun başlıklar da 360px'te taşmasın: harf sayısına göre ölçek
  const fit = Math.max(9, title.length);
  const fontSize = `clamp(3.5rem, ${(190 / fit).toFixed(2)}vw, 24rem)`;

  return (
    <section aria-labelledby="hero-title" className="bg-hero relative isolate flex min-h-[100svh] flex-col overflow-hidden pt-20 lg:pt-24">
      {/* İnce ızgara dokusu */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:72px_72px] [mask-image:radial-gradient(70%_60%_at_50%_50%,#000,transparent)]"
      />
      {video ? (
        <video
          aria-hidden="true"
          className="absolute inset-0 -z-10 size-full object-cover opacity-35"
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

      {/* Üst köşe bilgi satırları */}
      <div className="relative mx-auto flex w-full max-w-7xl items-start justify-between gap-4 px-4 pt-4 text-[0.65rem] font-semibold tracking-[0.16em] text-ink-200 uppercase sm:px-6 sm:text-xs sm:tracking-[0.24em] lg:px-8">
        <p className="dg-rise flex items-center gap-2 whitespace-nowrap" style={d(100)}>
          <span aria-hidden="true" className="size-1.5 rounded-full bg-red-600" />
          {HERO_DEFAULTS.corners[0]}
        </p>
        <ul className="dg-rise flex flex-col items-end gap-1.5 text-right sm:flex-row sm:gap-6" style={d(160)}>
          {HERO_DEFAULTS.corners.slice(1).map((c) => (
            <li key={c} className="flex items-center gap-2 whitespace-nowrap">
              <span aria-hidden="true" className="h-px w-4 bg-red-600" />
              {c}
            </li>
          ))}
        </ul>
      </div>

      {/* Dev başlık + sporcu */}
      <div className="relative flex flex-1 flex-col justify-center">
        <h1 id="hero-title" className="relative z-0 text-center">
          <span
            aria-hidden="true"
            className="block pt-[0.14em] font-display text-hero-gradient leading-[0.8] tracking-[-0.02em] whitespace-nowrap select-none [animation:dg-hero-in_1s_cubic-bezier(0.2,0.7,0.2,1)_both]"
            style={{ fontSize }}
          >
            {title}
          </span>
          <span className="sr-only">Demirezen Gym — Atakum / Samsun spor salonu</span>
        </h1>

      </div>

      {/* Sporcu: başlığın ÖNÜNDE, bölümün altına oturur */}
      <div aria-hidden={image ? undefined : true} className="pointer-events-none absolute inset-x-0 bottom-[30%] z-10 flex h-[42%] justify-center sm:bottom-0 sm:h-[80%]">
        {image ? (
          <MediaImage
            media={image}
            priority
            sizes="(min-width: 1024px) 720px, 90vw"
            className="h-full w-auto max-w-[92vw] object-contain object-bottom drop-shadow-[0_30px_60px_rgb(0_0_0/0.6)]"
          />
        ) : (
          <AthleteSilhouette priority className="h-full w-auto max-w-[80vw] object-contain object-bottom drop-shadow-[0_30px_60px_rgb(0_0_0/0.7)]" />
        )}
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[45%] bg-gradient-to-t sm:h-[38%] from-ink-950 via-ink-950/70 to-transparent" />

      {/* Alt satır: vurgu + CTA (sol), istatistik kartı (sağ) */}
      <div className="relative z-20 mx-auto grid w-full max-w-7xl gap-6 px-4 pb-24 sm:px-6 sm:pb-10 lg:grid-cols-[1fr_auto] lg:items-end lg:px-8 lg:pb-12">
        <div className="dg-rise max-w-md" style={d(250)}>
          <p className="text-2xl leading-tight font-semibold text-white italic sm:text-3xl">{tagline}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/ucretsiz-deneme" className={buttonClass("primary", "lg")}>
              Ücretsiz Deneme
              <ArrowRightIcon size={18} />
            </Link>
            <Link href="/program-testi" className={buttonClass("secondary", "lg")}>
              <TargetIcon size={18} />
              Programını Bul
            </Link>
          </div>
        </div>

        <div className="dg-rise glass flex w-fit items-center gap-4 rounded-card p-3 pr-5 sm:gap-5 sm:p-4 sm:pr-6" style={d(340)}>
          <span aria-hidden="true" className="bg-red-gradient inline-flex size-12 shrink-0 items-center sm:size-16 justify-center overflow-hidden rounded-2xl">
            <AthleteSilhouette className="mt-3 h-full w-auto" />
          </span>
          <dl className="flex gap-6">
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-display text-3xl leading-none text-white sm:text-4xl">{s.value}</dd>
                <dd aria-hidden="true" className="mt-1 text-xs font-medium tracking-wide text-ink-200 uppercase">
                  {s.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
