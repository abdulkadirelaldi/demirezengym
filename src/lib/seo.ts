// Sayfa metadata'sı tek yerden: başlık, açıklama, canonical, Open Graph ve X (Twitter) kartı her sayfada eksiksiz.
// Next, alt sayfada `openGraph` verilince kökteki değerleri devralmaz; bu yüzden her alan burada yeniden yazılır.
import type { Metadata } from "next";
import { SITE } from "@/content/site";

/** Başlık şablonu ("%s | Demirezen Gym") ile birlikte arama sonucunda kesilmeyen üst sınır */
export const TITLE_MAX = 60;
const SUFFIX = ` | ${SITE.name}`;
/** Varsayılan paylaşım görseli (app/opengraph-image.tsx) */
export const DEFAULT_OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: `${SITE.name} — Atakum / Samsun spor salonu` };

type PageSeo = {
  title: string;
  description: string;
  /** Kök göreli yol, ör. "/hizmetler" */
  path: string;
  /** Sayfaya özel görsel (kök göreli /media/... ya da mutlak) */
  image?: { url: string; width?: number | null; height?: number | null; alt?: string } | null;
  type?: "website" | "article" | "profile";
  /** article için */
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
  section?: string | null;
  /** Arama motorundan gizle (boş/ince sayfalar) */
  noindex?: boolean;
};

const SHORT_SUFFIX = ` | ${SITE.shortName}`;

/**
 * Marka her başlıkta kalır. Şablonla 60 karakteri aşan başlıkta kısa ek ("| Demirezen") kullanılır;
 * yine de uzunsa Google sondan kırpar, sayfa konusu başta olduğu için anlam kaybolmaz.
 */
export function fitTitle(title: string): Metadata["title"] {
  if (/demirezen/i.test(title)) return { absolute: title };
  if (title.length + SUFFIX.length <= TITLE_MAX) return title;
  // Alt başlıklı uzun başlıklarda ("X: Y", "X – Y") arama sonucunda ana kısım + marka gösterilir.
  const main = title.split(/\s*[:–—|]\s+/)[0].trim();
  const short = main.length >= 20 && main.length < title.length ? main : title;
  return { absolute: `${short}${SHORT_SUFFIX}` };
}

/** Panelden kısa girilmiş açıklamaları konumla tamamlar (arama sonucunda ~110–160 karakter idealdir). */
export function fullDescription(text: string): string {
  const t = text.trim();
  if (t.length >= 110) return t;
  const tail = ` ${SITE.name}, Atakum / Samsun.`;
  return /[.!?]$/.test(t) ? `${t}${tail}` : `${t}.${tail}`;
}

export function pageMetadata(p: PageSeo): Metadata {
  const title = p.path === "/" ? { absolute: p.title } : fitTitle(p.title);
  const shownTitle = typeof title === "string" ? `${title}${SUFFIX}` : (title as { absolute: string }).absolute;
  const image = p.image
    ? { url: p.image.url, ...(p.image.width ? { width: p.image.width } : {}), ...(p.image.height ? { height: p.image.height } : {}), alt: p.image.alt || p.title }
    : DEFAULT_OG_IMAGE;
  return {
    title,
    description: fullDescription(p.description),
    alternates: { canonical: p.path },
    openGraph: {
      type: p.type ?? "website",
      url: p.path,
      siteName: SITE.name,
      locale: SITE.locale,
      title: shownTitle,
      description: fullDescription(p.description),
      images: [image],
      ...(p.type === "article"
        ? { publishedTime: p.publishedTime, modifiedTime: p.modifiedTime, authors: p.authors, ...(p.section ? { section: p.section } : {}) }
        : {}),
    },
    twitter: { card: "summary_large_image", title: shownTitle, description: fullDescription(p.description), images: [image] },
    ...(p.noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
