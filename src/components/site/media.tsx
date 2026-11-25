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
export function AthleteSilhouette({ className, priority = false }: { className?: string; priority?: boolean }) {
  // Tek bir statik SVG dosyası: HTML'de tekrar eden satır içi SVG ve yinelenen id'ler olmaz, tarayıcı önbelleğe alır.
  return (
    <img
      src="/brand/athlete.svg"
      alt=""
      aria-hidden="true"
      width={400}
      height={520}
      draggable={false}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className={className}
    />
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
