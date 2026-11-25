// Medya render yardımcıları. MediaRef zaten sunucuda WebP varyantlarına (640/1280/1920) dönüştürülmüş olarak gelir;
// bu yüzden next/image optimizasyonu yerine yerel srcset'li <img> kullanılır (çift işlem ve sunucu RAM yükü yok).
/* eslint-disable @next/next/no-img-element */
import type { MediaRef } from "@/server/queries/types";
import { cx } from "@/components/ui/cx";

function srcSetOf(media: MediaRef) {
  return media.srcSet.length ? media.srcSet.map((s) => `${s.url} ${s.width}w`).join(", ") : undefined;
}

/** Sunucunun ürettiği URL'ler her zaman "/media/..." ile başlar; başka bir şey gelirse gösterilmez. */
function isSafeMediaUrl(url: string) {
  return url.startsWith("/media/") || url.startsWith("/uye/foto/");
}

export function MediaImage({
  media,
  sizes = "100vw",
  className,
  priority = false,
  alt,
}: {
  media: MediaRef;
  sizes?: string;
  className?: string;
  priority?: boolean;
  /** Varsayılan: media.alt. Dekoratifse "" ver. */
  alt?: string;
}) {
  const src = media.kind === "VIDEO" ? media.posterUrl : media.url;
  if (!src || !isSafeMediaUrl(src)) return null;
  return (
    <img
      src={media.kind === "IMAGE" && media.srcSet.length ? media.srcSet[Math.min(1, media.srcSet.length - 1)].url : src}
      srcSet={media.kind === "IMAGE" ? srcSetOf(media) : undefined}
      sizes={sizes}
      alt={alt ?? media.alt}
      width={media.width ?? undefined}
      height={media.height ?? undefined}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding={priority ? "sync" : "async"}
      className={className}
    />
  );
}

export function MediaVideo({ media, className, autoPlay = false }: { media: MediaRef; className?: string; autoPlay?: boolean }) {
  if (!isSafeMediaUrl(media.url)) return null;
  return (
    <video
      className={className}
      controls={!autoPlay}
      autoPlay={autoPlay}
      muted={autoPlay}
      loop={autoPlay}
      playsInline
      preload="metadata"
      poster={media.posterUrl && isSafeMediaUrl(media.posterUrl) ? media.posterUrl : undefined}
      aria-label={media.alt || undefined}
    >
      <source src={media.url} type={media.mimeType} />
    </video>
  );
}

/**
 * Görsel yokken yer tutucu: kırmızı parıltılı siyah zemin + soyut, başı üstünde halter kaldıran sporcu silueti.
 * Tamamen dekoratif (aria-hidden).
 */
export function AthleteSilhouette({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 520" className={className} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMax meet">
      <defs>
        <linearGradient id="dg-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#26262a" />
          <stop offset="1" stopColor="#070707" />
        </linearGradient>
        <linearGradient id="dg-rim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e01e22" stopOpacity="0.9" />
          <stop offset="0.5" stopColor="#e01e22" stopOpacity="0" />
          <stop offset="1" stopColor="#f23235" stopOpacity="0.7" />
        </linearGradient>
      </defs>
      {/* Halter */}
      <g fill="#18181a" stroke="#6b6b73" strokeWidth="1.5">
        <rect x="8" y="58" width="384" height="9" rx="4" />
        <rect x="30" y="20" width="22" height="84" rx="5" />
        <rect x="56" y="30" width="16" height="64" rx="4" />
        <rect x="348" y="20" width="22" height="84" rx="5" />
        <rect x="328" y="30" width="16" height="64" rx="4" />
      </g>
      {/* Sporcu: tek parça gövde (V-kesim, kilitli kollar) */}
      <path
        id="dg-athlete"
        fill="url(#dg-body)"
        d="M122 62 h24 l30 128 c6 -8 12 -12 18 -12 h12 c6 0 12 4 18 12 l30 -128 h24 l-22 150 c-2 18 -6 32 -12 44 c-4 10 -6 22 -8 36 l-6 58 c2 10 4 18 4 28 l-6 132 h-22 l-6 -100 l-6 100 h-22 l-6 -132 c0 -10 2 -18 4 -28 l-6 -58 c-2 -14 -4 -26 -8 -36 c-6 -12 -10 -26 -12 -44 Z"
      />
      <ellipse cx="200" cy="150" rx="23" ry="28" fill="url(#dg-body)" />
      <path
        d="M122 62 l22 150 c2 18 6 32 12 44 c4 10 6 22 8 36 l6 58 M278 62 l-22 150 c-2 18 -6 32 -12 44 c-4 10 -6 22 -8 36 l-6 58"
        fill="none"
        stroke="url(#dg-rim)"
        strokeWidth="2.5"
        opacity="0.9"
      />
    </svg>
  );
}

/** Kart görseli yoksa: degrade zemin + küçük ikon/silüet */
export function MediaPlaceholder({ className, label }: { className?: string; label?: string }) {
  return (
    <div className={cx("bg-hero relative flex items-end justify-center overflow-hidden", className)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <AthleteSilhouette className="h-[85%] w-auto opacity-80" />
    </div>
  );
}
