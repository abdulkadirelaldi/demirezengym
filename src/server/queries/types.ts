// FE ↔ BE SÖZLEŞME TİPLERİ (orkestratör tarafından yazıldı).
// Backend bu tipleri uygular; Frontend yalnızca bunlara göre kod yazar.
// Tip değişikliği = sözleşme değişikliği → orkestratöre raporla, tek taraflı değiştirme.

export type ActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
} | null;

/** Herkese açık medya referansı. url her zaman "/media/..." ile başlar. */
export type MediaRef = {
  id: string;
  kind: "IMAGE" | "VIDEO";
  url: string;
  alt: string;
  width: number | null;
  height: number | null;
  /** Görseller için genişliğe göre varyantlar (srcset). Küçükten büyüğe sıralı. */
  srcSet: { width: number; url: string }[];
  /** Videolar için kapak görseli */
  posterUrl: string | null;
  mimeType: string;
};

export type HeroStat = { value: string; label: string };
export type OpeningHour = { days: string; open: string; close: string };

export type PublicSettings = {
  heroTitle: string;
  heroSubtitle: string;
  heroImage: MediaRef | null;
  heroVideo: MediaRef | null;
  heroStats: HeroStat[];
  aboutTitle: string | null;
  aboutBody: string | null; // markdown
  aboutVideo: MediaRef | null;
  founderBody: string | null; // markdown, kurucunun kendi ağzından
  founderQuote: string | null;
  phone: string | null;
  whatsapp: string | null; // E.164
  email: string | null;
  address: string;
  mapEmbedUrl: string | null;
  openingHours: OpeningHour[];
  instagramUrl: string | null;
  youtubeUrl: string | null;
  tiktokUrl: string | null;
  referralEnabled: boolean;
  referralRewardText: string;
  referralFriendText: string;
  seoDescription: string | null;
};

/** Program testi / eşleştirme sözlüğü */
export const GOAL_TAGS = [
  "fat_loss",
  "muscle",
  "strength",
  "mobility",
  "competition",
  "rehab",
  "nutrition",
  "conditioning",
] as const;
export type GoalTag = (typeof GOAL_TAGS)[number];

export type ServiceIcon = "dumbbell" | "trophy" | "pilates" | "heart" | "apple" | "flame" | "activity";

export type ServiceListItem = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  icon: ServiceIcon | null;
  cover: MediaRef | null;
  tags: GoalTag[];
};
export type ServiceDetail = ServiceListItem & { body: string; seoDescription: string };

export type TrainerListItem = {
  id: string;
  slug: string;
  name: string;
  title: string;
  photo: MediaRef | null;
  specialties: GoalTag[];
  instagramUrl: string | null;
};
export type TrainerDetail = TrainerListItem & { bio: string | null; certificates: string[] };

export type PlanPeriod = "MONTHLY" | "QUARTERLY" | "SEMIANNUAL" | "ANNUAL" | "SESSION_PACK";
export type PlanItem = {
  id: string;
  slug: string;
  name: string;
  period: PlanPeriod;
  durationDays: number;
  priceKurus: number | null; // null → "Fiyat için arayın"
  oldPriceKurus: number | null;
  features: string[];
  isFeatured: boolean;
  tags: GoalTag[];
};

export type PostListItem = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover: MediaRef | null;
  category: string | null;
  publishedAt: string; // ISO
};
export type PostDetail = PostListItem & {
  body: string; // markdown; "::video[<mediaId>]" satırları video gömmedir
  authorName: string;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: string; // ISO
  /** body içinde ::video[id] ile geçen videolar (render için) */
  embeddedVideos: Record<string, MediaRef>;
};

export type TransformationItem = {
  id: string;
  displayName: string;
  headline: string;
  story: string | null;
  durationWeeks: number | null;
  before: MediaRef;
  after: MediaRef;
  tags: GoalTag[];
};

export type TestimonialItem = { id: string; name: string; role: string | null; content: string; rating: number | null };
export type FaqItem = { id: string; question: string; answer: string };
export type GalleryItemPublic = { id: string; media: MediaRef; caption: string | null; category: string | null };

export type PublicClassSession = {
  id: string;
  classTypeName: string;
  classTypeSlug: string;
  color: "red" | "white" | "ink" | null;
  trainerName: string | null;
  startsAt: string; // ISO
  endsAt: string; // ISO
  capacity: number;
  spotsLeft: number;
};

export type ReferrerInfo = { firstName: string; code: string } | null;

// ───────── Program testi ─────────
export type QuizAnswers = {
  goal: GoalTag; // ana hedef
  level: "beginner" | "intermediate" | "advanced";
  daysPerWeek: 2 | 3 | 4 | 5 | 6;
  preferredTime: "MORNING" | "AFTERNOON" | "EVENING";
  style: "solo" | "pt" | "group"; // kendi başına / kişisel antrenör / grup dersi
  limitation: "none" | "injury" | "postpartum" | "senior"; // ağrı/sakatlık vb. — detay İSTENMEZ (KVKK)
};
export type QuizResult = {
  headline: string; // ör. "Yağ yakımı + kondisyon programı"
  summary: string; // 1-2 cümle açıklama
  weeklyPlan: { day: string; focus: string }[]; // daysPerWeek kadar öğe
  services: ServiceListItem[]; // en fazla 2
  trainers: TrainerListItem[]; // en fazla 2
  plans: PlanItem[]; // en fazla 2, öne çıkan önce
};

// ───────── Üye portalı ─────────
export type MemberMe = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string | null;
  goals: string | null;
  referralCode: string;
  trainer: { name: string; title: string; photo: MediaRef | null } | null;
};

export type MemberMembership = {
  planName: string;
  startsOn: string; // YYYY-MM-DD
  endsOn: string; // YYYY-MM-DD
  daysLeft: number; // bugün dahil değil; geçmişse 0
  status: "ACTIVE" | "FROZEN" | "EXPIRED";
} | null;

export type ProgressPoint = {
  id: string;
  recordedOn: string; // YYYY-MM-DD
  weightKg: number | null;
  bodyFatPct: number | null;
  muscleKg: number | null;
  chestCm: number | null;
  waistCm: number | null;
  hipCm: number | null;
  armCm: number | null;
  thighCm: number | null;
  note: string | null;
  /** Yetki kontrollü özel URL (/uye/foto/<id>) — herkese açık değildir */
  photoUrl: string | null;
  createdByAdmin: boolean;
};

export type MemberBookableSession = PublicClassSession & {
  myBookingId: string | null; // bu üyenin aktif rezervasyonu varsa
  canBook: boolean; // kapasite, üyelik durumu, zaman kuralları
  canCancel: boolean; // ders başlangıcına ≥ 2 saat varsa
};

export type MemberReferralSummary = {
  code: string;
  shareUrl: string; // APP_URL + /davet/<code>
  rewardText: string;
  friendText: string;
  invited: number; // gelen aday sayısı
  joined: number; // üye olan
  rewardsEarned: number;
  rewardsGiven: number;
};

export type MemberDashboard = {
  me: MemberMe;
  membership: MemberMembership;
  upcomingBookings: MemberBookableSession[]; // en fazla 3
  latestProgress: ProgressPoint | null;
  firstProgress: ProgressPoint | null; // fark hesabı için
  referral: MemberReferralSummary;
};
