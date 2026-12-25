import "server-only";
// SÖZLEŞME — imzalar sabittir. İçerik okumaları "use cache" + cacheTag ile önbelleklenir;
// panel mutasyonları ilgili etiketi updateTag ile anında geçersiz kılar (bu yüzden ömürler uzun).
// Cache tag adları: settings, services, trainers, plans, posts, transformations, testimonials, faqs, gallery, schedule
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { TAGS } from "@/server/cache-tags";
import { extractVideoIds, mediaRefsByIds } from "@/server/media-refs";
import {
  GOAL_TAGS,
  type FaqItem, type GalleryItemPublic, type GoalTag, type HeroStat, type OpeningHour, type PlanItem, type PostDetail,
  type PostListItem, type PublicClassSession, type PublicSettings, type ReferrerInfo, type ServiceDetail, type ServiceIcon,
  type ServiceListItem, type TestimonialItem, type TrainerDetail, type TrainerListItem, type TransformationItem,
} from "./types";

const SETTINGS_ID = "singleton";
const SERVICE_ICONS: readonly ServiceIcon[] = ["dumbbell", "trophy", "pilates", "heart", "apple", "flame", "activity"];

const goalTags = (tags: string[]): GoalTag[] => tags.filter((t): t is GoalTag => (GOAL_TAGS as readonly string[]).includes(t));
const iconOf = (v: string | null): ServiceIcon | null => (v && (SERVICE_ICONS as readonly string[]).includes(v) ? (v as ServiceIcon) : null);
const validSlug = (s: unknown): s is string => typeof s === "string" && s.length > 0 && s.length <= 100 && /^[a-z0-9-]+$/.test(s);

function heroStatsOf(v: unknown): HeroStat[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((x): x is HeroStat => !!x && typeof x === "object" && typeof x.value === "string" && typeof x.label === "string")
    .slice(0, 4)
    .map(({ value, label }) => ({ value, label }));
}

function openingHoursOf(v: unknown): OpeningHour[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((x): x is OpeningHour => !!x && typeof x === "object" && typeof x.days === "string" && typeof x.open === "string" && typeof x.close === "string")
    .slice(0, 7)
    .map(({ days, open, close }) => ({ days, open, close }));
}

const DEFAULT_SETTINGS: PublicSettings = {
  heroTitle: "DEMİREZEN", heroSubtitle: "Atakum'un gerçek gelişim salonu", heroImage: null, heroVideo: null,
  heroStats: [], aboutTitle: null, aboutBody: null, aboutVideo: null, founderBody: null, founderQuote: null, phone: null, whatsapp: null, email: null,
  address: "Körfez, Çilingiroğlu Cd. No:12/A, 55270 Atakum/Samsun", mapEmbedUrl: null, openingHours: [],
  instagramUrl: "https://www.instagram.com/demirezengym/", youtubeUrl: null, tiktokUrl: null,
  referralEnabled: true, referralRewardText: "Arkadaşın üye olursa sana 1 ay ücretsiz",
  referralFriendText: "Davetle gelene ücretsiz deneme günü + kayıtta indirim", seoDescription: null,
};

export async function getSiteSettings(): Promise<PublicSettings> {
  "use cache";
  cacheTag(TAGS.settings, TAGS.media);
  cacheLife("days");
  const s = await db.siteSettings.findUnique({ where: { id: SETTINGS_ID } });
  if (!s) return DEFAULT_SETTINGS;
  const media = await mediaRefsByIds([s.heroImageId, s.heroVideoId, s.aboutVideoId]);
  const pick = (id: string | null, kind: "IMAGE" | "VIDEO") => {
    const m = id ? media.get(id) : undefined;
    return m && m.kind === kind ? m : null;
  };
  return {
    heroTitle: s.heroTitle,
    heroSubtitle: s.heroSubtitle,
    heroImage: pick(s.heroImageId, "IMAGE"),
    heroVideo: pick(s.heroVideoId, "VIDEO"),
    heroStats: heroStatsOf(s.heroStats),
    aboutTitle: s.aboutTitle,
    aboutBody: s.aboutBody,
    aboutVideo: pick(s.aboutVideoId, "VIDEO"),
    founderBody: s.founderBody,
    founderQuote: s.founderQuote,
    phone: s.phone,
    whatsapp: s.whatsapp,
    email: s.email,
    address: s.address,
    mapEmbedUrl: s.mapEmbedUrl && s.mapEmbedUrl.startsWith("https://www.google.com/maps/embed?") ? s.mapEmbedUrl : null,
    openingHours: openingHoursOf(s.openingHours),
    instagramUrl: s.instagramUrl,
    youtubeUrl: s.youtubeUrl,
    tiktokUrl: s.tiktokUrl,
    referralEnabled: s.referralEnabled,
    referralRewardText: s.referralRewardText,
    referralFriendText: s.referralFriendText,
    seoDescription: s.seoDescription,
  };
}

// ───────────── Hizmetler ─────────────

export async function getPublishedServices(): Promise<ServiceListItem[]> {
  "use cache";
  cacheTag(TAGS.services, TAGS.media);
  cacheLife("days");
  const rows = await db.service.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    select: { id: true, slug: true, title: true, summary: true, icon: true, coverId: true, tags: true },
  });
  const media = await mediaRefsByIds(rows.map((r) => r.coverId));
  return rows.map((r) => ({
    id: r.id, slug: r.slug, title: r.title, summary: r.summary, icon: iconOf(r.icon),
    cover: (r.coverId && media.get(r.coverId)) || null, tags: goalTags(r.tags),
  }));
}

export async function getServiceBySlug(slug: string): Promise<ServiceDetail | null> {
  "use cache";
  cacheTag(TAGS.services, TAGS.media);
  cacheLife("days");
  if (!validSlug(slug)) return null;
  const r = await db.service.findFirst({ where: { slug, isPublished: true } });
  if (!r) return null;
  const media = await mediaRefsByIds([r.coverId]);
  return {
    id: r.id, slug: r.slug, title: r.title, summary: r.summary, icon: iconOf(r.icon),
    cover: (r.coverId && media.get(r.coverId)) || null, tags: goalTags(r.tags),
    body: r.body, seoDescription: r.summary.slice(0, 170),
  };
}

// ───────────── Eğitmenler ─────────────

export async function getPublishedTrainers(): Promise<TrainerListItem[]> {
  "use cache";
  cacheTag(TAGS.trainers, TAGS.media);
  cacheLife("days");
  const rows = await db.trainer.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, slug: true, name: true, title: true, photoId: true, specialties: true, instagramUrl: true },
  });
  const media = await mediaRefsByIds(rows.map((r) => r.photoId));
  return rows.map((r) => ({
    id: r.id, slug: r.slug, name: r.name, title: r.title, photo: (r.photoId && media.get(r.photoId)) || null,
    specialties: goalTags(r.specialties), instagramUrl: r.instagramUrl,
  }));
}

export async function getTrainerBySlug(slug: string): Promise<TrainerDetail | null> {
  "use cache";
  cacheTag(TAGS.trainers, TAGS.media);
  cacheLife("days");
  if (!validSlug(slug)) return null;
  const r = await db.trainer.findFirst({ where: { slug, isPublished: true } });
  if (!r) return null;
  const media = await mediaRefsByIds([r.photoId]);
  return {
    id: r.id, slug: r.slug, name: r.name, title: r.title, photo: (r.photoId && media.get(r.photoId)) || null,
    specialties: goalTags(r.specialties), instagramUrl: r.instagramUrl, bio: r.bio, certificates: r.certificates,
  };
}

/** Kurucu: unvanında "Kurucu" geçen ilk yayındaki eğitmen (Hakkımızda → Hakkımda bölümü, yapısal verideki founder ile aynı kural). */
export async function getFounder(): Promise<TrainerDetail | null> {
  "use cache";
  cacheTag(TAGS.trainers, TAGS.media);
  cacheLife("days");
  const r = await db.trainer.findFirst({
    where: { isPublished: true, title: { contains: "kurucu", mode: "insensitive" } },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { slug: true },
  });
  return r ? getTrainerBySlug(r.slug) : null;
}

// ───────────── Paketler ─────────────

export async function getPublishedPlans(): Promise<PlanItem[]> {
  "use cache";
  cacheTag(TAGS.plans);
  cacheLife("days");
  const rows = await db.plan.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { durationDays: "asc" }],
  });
  return rows.map((r) => ({
    id: r.id, slug: r.slug, name: r.name, period: r.period, durationDays: r.durationDays, priceKurus: r.priceKurus,
    oldPriceKurus: r.oldPriceKurus, features: r.features, isFeatured: r.isFeatured, tags: goalTags(r.tags),
  }));
}

// ───────────── Blog ─────────────

/**
 * Yayında: işaretli VE yayın tarihi geldi (publishedAt <= şimdi). İleri tarihli yazı tarihine kadar görünmez.
 * Blog okumaları bu yüzden "hours" ömürlüdür: ileri tarihli yazı en geç ~1 saat içinde kendiliğinden görünür.
 */
const publishedPostWhere = () => ({ isPublished: true, publishedAt: { not: null, lte: new Date() } });
const postListSelect = {
  id: true, slug: true, title: true, excerpt: true, coverId: true, category: true, publishedAt: true,
} as const;
type PostListRow = { id: string; slug: string; title: string; excerpt: string; coverId: string | null; category: string | null; publishedAt: Date | null };

async function toPostListItems(rows: PostListRow[]): Promise<PostListItem[]> {
  const media = await mediaRefsByIds(rows.map((r) => r.coverId));
  return rows.map((r) => ({
    id: r.id, slug: r.slug, title: r.title, excerpt: r.excerpt, cover: (r.coverId && media.get(r.coverId)) || null,
    category: r.category, publishedAt: (r.publishedAt ?? new Date(0)).toISOString(),
  }));
}

export async function getPublishedPosts(opts: { page: number; pageSize: number; category?: string }): Promise<{ items: PostListItem[]; total: number; categories: string[] }> {
  "use cache";
  cacheTag(TAGS.posts, TAGS.media);
  cacheLife("hours");
  // Argümanlar doğrudan çağrıda rastgele olabilir (A-11): yalnızca sayı/string kabul edilir.
  const o: Partial<Record<"page" | "pageSize" | "category", unknown>> = opts && typeof opts === "object" ? opts : {};
  const pageSize = Math.min(Math.max(Math.trunc(Number(o.pageSize)) || 9, 1), 50);
  const page = Math.min(Math.max(Math.trunc(Number(o.page)) || 1, 1), 1000);
  const category = typeof o.category === "string" && o.category.length <= 40 ? o.category : undefined;
  const where = { ...publishedPostWhere(), ...(category ? { category } : {}) };
  const [rows, total, cats] = await Promise.all([
    db.post.findMany({ where, orderBy: { publishedAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize, select: postListSelect }),
    db.post.count({ where }),
    db.post.findMany({ where: { ...publishedPostWhere(), category: { not: null } }, distinct: ["category"], select: { category: true }, orderBy: { category: "asc" } }),
  ]);
  return {
    items: await toPostListItems(rows),
    total,
    categories: cats.map((c) => c.category).filter((c): c is string => Boolean(c)),
  };
}

export async function getLatestPosts(limit: number): Promise<PostListItem[]> {
  "use cache";
  cacheTag(TAGS.posts, TAGS.media);
  cacheLife("hours");
  const take = Math.min(Math.max(Math.trunc(Number(limit)) || 3, 1), 20);
  const rows = await db.post.findMany({ where: publishedPostWhere(), orderBy: { publishedAt: "desc" }, take, select: postListSelect });
  return toPostListItems(rows);
}

export async function getPostBySlug(slug: string): Promise<PostDetail | null> {
  "use cache";
  cacheTag(TAGS.posts, TAGS.media);
  cacheLife("hours");
  if (!validSlug(slug)) return null;
  const p = await db.post.findFirst({ where: { slug, ...publishedPostWhere() } });
  if (!p) return null;
  const [item] = await toPostListItems([p]);
  const videos = await mediaRefsByIds(extractVideoIds(p.body));
  const embeddedVideos: Record<string, PostDetail["embeddedVideos"][string]> = {};
  for (const [id, ref] of videos) if (ref.kind === "VIDEO") embeddedVideos[id] = ref;
  return {
    ...item,
    body: p.body,
    authorName: p.authorName,
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    updatedAt: p.updatedAt.toISOString(),
    embeddedVideos,
  };
}

// ───────────── Dönüşümler / yorumlar / SSS / galeri ─────────────

export async function getPublishedTransformations(): Promise<TransformationItem[]> {
  "use cache";
  cacheTag(TAGS.transformations, TAGS.media);
  cacheLife("days");
  // Açık rıza onayı olmadan ASLA yayınlanmaz (çift kontrol).
  const rows = await db.transformation.findMany({
    where: { isPublished: true, consentConfirmed: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });
  const media = await mediaRefsByIds(rows.flatMap((r) => [r.beforeId, r.afterId]));
  return rows.flatMap((r) => {
    const before = media.get(r.beforeId);
    const after = media.get(r.afterId);
    if (!before || !after) return [];
    return [{
      id: r.id, displayName: r.displayName, headline: r.headline, story: r.story, durationWeeks: r.durationWeeks,
      before, after, tags: goalTags(r.tags),
    }];
  });
}

export async function getPublishedTestimonials(): Promise<TestimonialItem[]> {
  "use cache";
  cacheTag(TAGS.testimonials);
  cacheLife("days");
  return db.testimonial.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: { id: true, name: true, role: true, content: true, rating: true },
  });
}

export async function getPublishedFaqs(): Promise<FaqItem[]> {
  "use cache";
  cacheTag(TAGS.faqs);
  cacheLife("days");
  return db.faq.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true, question: true, answer: true },
  });
}

export async function getGalleryItems(): Promise<GalleryItemPublic[]> {
  "use cache";
  cacheTag(TAGS.gallery, TAGS.media);
  cacheLife("days");
  const rows = await db.galleryItem.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: { id: true, mediaId: true, caption: true, category: true },
    take: 200,
  });
  const media = await mediaRefsByIds(rows.map((r) => r.mediaId));
  return rows.flatMap((r) => {
    const m = media.get(r.mediaId);
    return m ? [{ id: r.id, media: m, caption: r.caption, category: r.category }] : [];
  });
}

// ───────────── Ders programı ─────────────

const MINUTE = 60_000;
const COLORS = ["red", "white", "ink"] as const;
const colorOf = (c: string | null): PublicClassSession["color"] => (c && (COLORS as readonly string[]).includes(c) ? (c as PublicClassSession["color"]) : null);

/**
 * from/to: ISO. Yalnızca SCHEDULED ve gelecekteki dersler, startsAt artan.
 * Kısa ömürlü önbellek (kalan kontenjan): Next bunu prerender'a dahil etmez, istek anında çözülen
 * bir "dinamik delik" olur → çağıran bileşen <Suspense> içinde olmalı. Rezervasyon/iptal ve panel
 * işlemleri `schedule` etiketini anında geçersiz kılar.
 */
export async function getPublicSchedule(opts: { from: Date; to: Date }): Promise<PublicClassSession[]> {
  const fromMs = opts?.from instanceof Date ? opts.from.getTime() : NaN;
  const toMs = opts?.to instanceof Date ? opts.to.getTime() : NaN;
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs)) return [];
  // Dakikaya yuvarla: önbellek anahtarı her milisaniyede değişmesin.
  return getScheduleCached(
    new Date(Math.floor(fromMs / MINUTE) * MINUTE).toISOString(),
    new Date(Math.ceil(toMs / MINUTE) * MINUTE).toISOString(),
  );
}

const MAX_SCHEDULE_RANGE = 62 * 24 * 60 * MINUTE;
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

/**
 * "use cache" fonksiyonları sunucu referansı olarak doğrudan (rastgele argümanla) çağrılabilir (A-11);
 * bu yüzden TÜM argüman doğrulaması ve kırpma burada, önbellekli fonksiyonun İÇİNDEDİR.
 * Yalnızca herkese açık ders verisi döner (kişisel veri yok).
 */
export async function getScheduleCached(fromIso: unknown, toIso: unknown): Promise<PublicClassSession[]> {
  "use cache";
  cacheTag(TAGS.schedule);
  cacheLife({ stale: 30, revalidate: 30, expire: 60 });
  if (typeof fromIso !== "string" || typeof toIso !== "string" || !ISO_RE.test(fromIso) || !ISO_RE.test(toIso)) return [];
  const fromMs = Date.parse(fromIso);
  let toMs = Date.parse(toIso);
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs)) return [];
  if (toMs - fromMs > MAX_SCHEDULE_RANGE) toMs = fromMs + MAX_SCHEDULE_RANGE;
  if (toMs <= fromMs) return [];
  return loadSchedule(new Date(fromMs), new Date(toMs));
}

/** Önbelleksiz okuma (üye portalı da kullanır). */
export async function loadSchedule(from: Date, to: Date): Promise<PublicClassSession[]> {
  const now = new Date();
  const rows = await db.classSession.findMany({
    where: { status: "SCHEDULED", startsAt: { gt: from > now ? from : now, lt: to }, classType: { isActive: true } },
    orderBy: { startsAt: "asc" },
    take: 500,
    include: {
      classType: { select: { name: true, slug: true, color: true } },
      trainer: { select: { name: true } },
      _count: { select: { bookings: { where: { status: { in: ["BOOKED", "ATTENDED"] } } } } },
    },
  });
  return rows.map((s) => ({
    id: s.id,
    classTypeName: s.classType.name,
    classTypeSlug: s.classType.slug,
    color: colorOf(s.classType.color),
    trainerName: s.trainer?.name ?? null,
    startsAt: s.startsAt.toISOString(),
    endsAt: s.endsAt.toISOString(),
    capacity: s.capacity,
    spotsLeft: Math.max(0, s.capacity - s._count.bookings),
  }));
}

// ───────────── Davet eden ─────────────

/** Geçerli ve aktif üyeye ait kod → sadece ad (soyad YOK). Geçersizse null. referralEnabled=false ise null. */
export async function getReferrerByCode(code: string): Promise<ReferrerInfo> {
  return getReferrerCached(typeof code === "string" ? code.trim().toUpperCase() : "");
}

/** Doğrulama önbellekli fonksiyonun İÇİNDE (A-11). Yalnızca ad döner — soyad/telefon YOK. */
async function getReferrerCached(code: unknown): Promise<ReferrerInfo> {
  "use cache";
  cacheTag(TAGS.referrers, TAGS.settings);
  cacheLife("hours");
  if (typeof code !== "string" || !/^[A-Z0-9]{4,12}$/.test(code)) return null;
  const [settings, m] = await Promise.all([
    db.siteSettings.findUnique({ where: { id: SETTINGS_ID }, select: { referralEnabled: true } }),
    db.member.findUnique({ where: { referralCode: code }, select: { firstName: true, referralCode: true, status: true } }),
  ]);
  if (settings && !settings.referralEnabled) return null;
  if (!m || m.status === "DISABLED" || m.status === "INVITED") return null;
  return { firstName: m.firstName, code: m.referralCode };
}
