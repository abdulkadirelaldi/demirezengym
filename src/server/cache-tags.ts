// Önbellek etiketleri (FE ↔ BE sözleşmesindeki adlar + yardımcılar).
export const TAGS = {
  settings: "settings",
  services: "services",
  trainers: "trainers",
  plans: "plans",
  posts: "posts",
  transformations: "transformations",
  testimonials: "testimonials",
  faqs: "faqs",
  gallery: "gallery",
  schedule: "schedule",
  /** Medya alt metni/kapak değişince tüm içerik okumaları tazelensin */
  media: "media",
  /** /davet/[kod] — davet eden üyenin adı */
  referrers: "referrers",
} as const;

export type CacheTag = (typeof TAGS)[keyof typeof TAGS];

/** Medya içeren tüm içerik etiketleri */
export const MEDIA_DEPENDENT_TAGS: CacheTag[] = [
  TAGS.settings, TAGS.services, TAGS.trainers, TAGS.posts, TAGS.transformations, TAGS.gallery, TAGS.media,
];
