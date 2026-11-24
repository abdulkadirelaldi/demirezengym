import "server-only";
// SÖZLEŞME — imzalar sabittir. Gövdeler STUB: Backend ajanı Prisma + "use cache" + cacheTag ile uygular.
// Cache tag adları: settings, services, trainers, plans, posts, transformations, testimonials, faqs, gallery, schedule
import type {
  FaqItem, GalleryItemPublic, PlanItem, PostDetail, PostListItem, PublicClassSession, PublicSettings,
  ReferrerInfo, ServiceDetail, ServiceListItem, TestimonialItem, TrainerDetail, TrainerListItem, TransformationItem,
} from "./types";

export async function getSiteSettings(): Promise<PublicSettings> {
  return {
    heroTitle: "DEMİREZEN", heroSubtitle: "Atakum'un gerçek gelişim salonu", heroImage: null, heroVideo: null,
    heroStats: [], aboutTitle: null, aboutBody: null, aboutVideo: null, phone: null, whatsapp: null, email: null,
    address: "Körfez, Çilingiroğlu Cd. No:12/A, 55270 Atakum/Samsun", mapEmbedUrl: null, openingHours: [],
    instagramUrl: "https://www.instagram.com/demirezengym/", youtubeUrl: null, tiktokUrl: null,
    referralEnabled: true, referralRewardText: "Arkadaşın üye olursa sana 1 ay ücretsiz",
    referralFriendText: "Davetle gelene ücretsiz deneme günü + kayıtta indirim", seoDescription: null,
  };
}
export async function getPublishedServices(): Promise<ServiceListItem[]> { return []; }
export async function getServiceBySlug(slug: string): Promise<ServiceDetail | null> { void slug; return null; }
export async function getPublishedTrainers(): Promise<TrainerListItem[]> { return []; }
export async function getTrainerBySlug(slug: string): Promise<TrainerDetail | null> { void slug; return null; }
export async function getPublishedPlans(): Promise<PlanItem[]> { return []; }
export async function getPublishedPosts(opts: { page: number; pageSize: number; category?: string }): Promise<{ items: PostListItem[]; total: number; categories: string[] }> { void opts; return { items: [], total: 0, categories: [] }; }
export async function getLatestPosts(limit: number): Promise<PostListItem[]> { void limit; return []; }
export async function getPostBySlug(slug: string): Promise<PostDetail | null> { void slug; return null; }
export async function getPublishedTransformations(): Promise<TransformationItem[]> { return []; }
export async function getPublishedTestimonials(): Promise<TestimonialItem[]> { return []; }
export async function getPublishedFaqs(): Promise<FaqItem[]> { return []; }
export async function getGalleryItems(): Promise<GalleryItemPublic[]> { return []; }
/** from/to: ISO. Yalnızca SCHEDULED ve gelecekteki dersler, startsAt artan. */
export async function getPublicSchedule(opts: { from: Date; to: Date }): Promise<PublicClassSession[]> { void opts; return []; }
/** Geçerli ve aktif üyeye ait kod → sadece ad (soyad YOK). Geçersizse null. referralEnabled=false ise null. */
export async function getReferrerByCode(code: string): Promise<ReferrerInfo> { void code; return null; }
