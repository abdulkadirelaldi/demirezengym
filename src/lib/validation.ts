// Tüm form girdileri için zod şemaları. Hata mesajları Türkçe ve kullanıcı dostu.
import { z } from "zod";
import { GOAL_TAGS } from "@/server/queries/types";
import { ADMIN_PASSWORD_MIN, memberPasswordProblem } from "@/lib/passwords";
import { normalizeTrMobile } from "@/lib/phone";
import { SLUG_PATTERN } from "@/lib/slug";
import { addDaysToKey, isDateKey, isTimeKey, todayKey } from "@/lib/time";

// ───────────── Yardımcılar ─────────────

const blankToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const blankToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : (v ?? null));

/** Zorunlu metin. Boşsa "… zorunludur." ve diğer kontroller çalışmaz. */
export const requiredText = (label: string, max: number, min = 1) => {
  const base = z
    .string({ error: `${label} zorunludur.` })
    .trim()
    .min(1, { error: `${label} zorunludur.`, abort: true });
  return (min > 1 ? base.min(min, { error: `${label} en az ${min} karakter olmalıdır.` }) : base).max(max, {
    error: `${label} en fazla ${max} karakter olabilir.`,
  });
};

export const optionalText = (label: string, max: number) =>
  z.preprocess(blankToUndefined, z.string().trim().max(max, { error: `${label} en fazla ${max} karakter olabilir.` }).optional());

/** Panelde boş bırakılabilen alanlar: boş → null (DB'de temizlenir). */
export const nullableText = (label: string, max: number) =>
  z.preprocess(blankToNull, z.string().trim().max(max, { error: `${label} en fazla ${max} karakter olabilir.` }).nullable());

export const emailField = z
  .string({ error: "E-posta zorunludur." })
  .trim()
  .toLowerCase()
  .min(1, { error: "E-posta zorunludur.", abort: true })
  .max(254, { error: "E-posta adresi çok uzun." })
  .pipe(z.email({ error: "Geçerli bir e-posta adresi gir." }));

export const optionalEmail = z.preprocess(blankToUndefined, emailField.optional());
export const nullableEmail = z.preprocess(blankToNull, emailField.nullable());

/** TR cep telefonu → E.164 (+905XXXXXXXXX) */
export const mobileField = z
  .string({ error: "Telefon zorunludur." })
  .trim()
  .min(1, { error: "Telefon zorunludur.", abort: true })
  .max(25, { error: "Telefon numarası çok uzun.", abort: true })
  .transform((v, ctx) => {
    const n = normalizeTrMobile(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Geçerli bir cep telefonu gir (ör. 0532 123 45 67)." });
      return z.NEVER;
    }
    return n;
  });

export const nullableMobile = z.preprocess(blankToNull, mobileField.nullable());

export const kvkkField = z.literal("on", { error: "Devam etmek için KVKK aydınlatma metnini onaylaman gerekir." });

/** Formdan gelen checkbox: "on" → true, yok → false. */
export const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

export const intField = (label: string, min: number, max: number, fallback?: number) =>
  z.preprocess(
    (v) => {
      if (v === undefined || v === null || (typeof v === "string" && v.trim() === "")) return fallback;
      return typeof v === "string" ? Number(v.replace(",", ".")) : v;
    },
    z
      .number({ error: (iss) => (iss.input === undefined ? `${label} zorunludur.` : `${label} bir sayı olmalıdır.`) })
      .int({ error: `${label} tam sayı olmalıdır.` })
      .min(min, { error: `${label} en az ${min} olabilir.` })
      .max(max, { error: `${label} en fazla ${max} olabilir.` }),
  );

export const nullableInt = (label: string, min: number, max: number) =>
  z.preprocess(
    (v) => (v === undefined || v === null || (typeof v === "string" && v.trim() === "") ? null : typeof v === "string" ? Number(v) : v),
    z
      .number({ error: `${label} bir sayı olmalıdır.` })
      .int({ error: `${label} tam sayı olmalıdır.` })
      .min(min, { error: `${label} en az ${min} olabilir.` })
      .max(max, { error: `${label} en fazla ${max} olabilir.` })
      .nullable(),
  );

/** Ondalıklı ölçüm (virgül de kabul): boş → undefined */
export const decimalField = (label: string, min: number, max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" ? (v.trim() === "" ? undefined : Number(v.trim().replace(",", "."))) : v),
    z
      .number({ error: `${label} bir sayı olmalıdır.` })
      .min(min, { error: `${label} en az ${min} olabilir.` })
      .max(max, { error: `${label} en fazla ${max} olabilir.` })
      .optional(),
  );

/** TL girişi → kuruş (Int). Boş → null. "1.250" ve "1250,50" kabul. */
export const tlToKurusField = (label: string) =>
  z.preprocess(
    (v) => {
      if (typeof v !== "string" || v.trim() === "") return null;
      const clean = v.trim().replace(/\s|₺|TL/gi, "");
      const normalized = clean.includes(",") ? clean.replace(/\./g, "").replace(",", ".") : clean.replace(/\.(?=\d{3}(\D|$))/g, "");
      const n = Number(normalized);
      return Number.isFinite(n) ? Math.round(n * 100) : NaN;
    },
    z
      .number({ error: `${label} geçerli bir tutar olmalıdır.` })
      .int()
      .min(0, { error: `${label} negatif olamaz.` })
      .max(100_000_000, { error: `${label} çok büyük.` })
      .nullable(),
  );

export const idField = z.string().trim().min(1).max(40).regex(/^[a-z0-9]+$/i, { error: "Geçersiz kayıt." });
export const optionalId = z.preprocess(blankToUndefined, idField.optional());
export const nullableId = z.preprocess(blankToNull, idField.nullable());

export const dateKeyField = (label: string) =>
  z
    .string({ error: `${label} zorunludur.` })
    .trim()
    .min(1, { error: `${label} zorunludur.`, abort: true })
    .refine(isDateKey, { error: `Geçerli bir ${label.toLocaleLowerCase("tr-TR")} seç.` });

export const timeKeyField = (label: string) =>
  z
    .string({ error: `${label} zorunludur.` })
    .trim()
    .min(1, { error: `${label} zorunludur.`, abort: true })
    .refine(isTimeKey, { error: `${label} SS:DD biçiminde olmalıdır.` });

export const goalTagsField = z.array(z.enum(GOAL_TAGS)).max(GOAL_TAGS.length).default([]);

/** Satır satır liste (özellikler, sertifikalar): boş satırlar atılır. */
export const linesField = (label: string, maxItems: number, maxLen: number) =>
  z.preprocess(
    (v) => (typeof v === "string" ? v.split(/\r?\n/).map((s) => s.trim()).filter(Boolean) : []),
    z
      .array(z.string().max(maxLen, { error: `${label}: her satır en fazla ${maxLen} karakter olabilir.` }))
      .max(maxItems, { error: `${label}: en fazla ${maxItems} satır.` }),
  );

export const httpsUrlField = (label: string) =>
  z.preprocess(
    blankToNull,
    z
      .string()
      .trim()
      .max(500, { error: `${label} çok uzun.` })
      .refine((v) => /^https:\/\/[^\s<>"']+$/.test(v), { error: `${label} https:// ile başlamalıdır.` })
      .nullable(),
  );

export const slugField = z.preprocess(
  blankToUndefined,
  z
    .string()
    .trim()
    .toLowerCase()
    .max(80, { error: "Adres (slug) en fazla 80 karakter olabilir." })
    .regex(SLUG_PATTERN, { error: "Adres (slug) yalnızca küçük harf, rakam ve tire içerebilir." })
    .optional(),
);

const honeypot = z.preprocess(blankToUndefined, z.string().max(0).optional());

// ───────────── Public formlar ─────────────

export const TIME_SLOTS = ["MORNING", "AFTERNOON", "EVENING"] as const;
export const LEAD_FORM_SOURCES = ["TRIAL", "QUIZ", "PLAN", "REFERRAL"] as const;

export const trialRequestSchema = z.object({
  fullName: requiredText("Ad soyad", 100, 3),
  phone: mobileField,
  email: optionalEmail,
  source: z.preprocess((v) => v ?? "TRIAL", z.enum(LEAD_FORM_SOURCES, { error: "Geçersiz form." })),
  preferredDate: z.preprocess(
    blankToUndefined,
    z
      .string()
      .refine(isDateKey, { error: "Geçerli bir tarih seç." })
      .refine((v) => v >= todayKey() && v <= addDaysToKey(todayKey(), 30), {
        error: "Tarih bugünden itibaren 30 gün içinde olmalı.",
      })
      .optional(),
  ),
  preferredTimeSlot: z.preprocess(blankToUndefined, z.enum(TIME_SLOTS, { error: "Geçerli bir zaman dilimi seç." }).optional()),
  interestedPlanId: optionalId,
  referralCode: z.preprocess(blankToUndefined, z.string().trim().toUpperCase().max(16).optional()),
  message: optionalText("Mesaj", 1000),
  context: z.preprocess(blankToUndefined, z.string().max(4000).optional()),
  kvkkConsent: kvkkField,
  marketingConsent: checkbox,
  website: honeypot,
});
export type TrialRequestInput = z.infer<typeof trialRequestSchema>;

export const contactSchema = z.object({
  fullName: requiredText("Ad soyad", 100, 3),
  phone: mobileField,
  email: optionalEmail,
  message: requiredText("Mesaj", 2000, 10),
  kvkkConsent: kvkkField,
  marketingConsent: checkbox,
  website: honeypot,
});

export const calculatorReportSchema = z.object({
  fullName: requiredText("Ad soyad", 100, 3),
  phone: mobileField,
  email: emailField,
  calculator: z.enum(["bmi", "calorie", "onerm"], { error: "Geçersiz hesaplayıcı." }),
  inputs: z.string({ error: "Hesaplama bilgisi eksik." }).min(2).max(2000),
  kvkkConsent: kvkkField,
  marketingConsent: checkbox,
  website: honeypot,
});

export const quizAnswersSchema = z.object({
  goal: z.enum(GOAL_TAGS),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  daysPerWeek: z.union([z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)]),
  preferredTime: z.enum(TIME_SLOTS),
  style: z.enum(["solo", "pt", "group"]),
  limitation: z.enum(["none", "injury", "postpartum", "senior"]),
});

// ───────────── Üye formları ─────────────

const memberPasswordField = z
  .string({ error: "Şifre zorunludur." })
  .min(1, { error: "Şifre zorunludur.", abort: true })
  .superRefine((v, ctx) => {
    const p = memberPasswordProblem(v);
    if (p) ctx.addIssue({ code: "custom", message: p });
  });

const passwordsMatch = (d: { password: string; passwordConfirm: string }) => d.password === d.passwordConfirm;
const MISMATCH = { path: ["passwordConfirm"], error: "Şifreler eşleşmiyor." };
const passwordConfirmField = z.string({ error: "Şifre tekrarı zorunludur." });

export const memberLoginSchema = z.object({
  phone: z.string().max(40),
  password: z.string().min(1).max(200),
  next: z.string().max(200).optional(),
});

export const acceptInviteSchema = z
  .object({
    token: z.string().min(10).max(100),
    password: memberPasswordField,
    passwordConfirm: passwordConfirmField,
    kvkkConsent: kvkkField,
  })
  .refine(passwordsMatch, MISMATCH);

export const resetPasswordSchema = z
  .object({ token: z.string().min(10).max(100), password: memberPasswordField, passwordConfirm: passwordConfirmField })
  .refine(passwordsMatch, MISMATCH);

export const changeMemberPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, { error: "Mevcut şifre zorunludur." }).max(200),
    password: memberPasswordField,
    passwordConfirm: passwordConfirmField,
  })
  .refine(passwordsMatch, MISMATCH)
  .refine((d) => d.password !== d.currentPassword, { path: ["password"], error: "Yeni şifre mevcut şifreden farklı olmalı." });

export const memberProfileSchema = z.object({
  email: nullableEmail,
  goals: nullableText("Hedef notu", 500),
});

/** Ölçüm alanları (kg / % / cm) */
export const measurementShape = {
  weightKg: decimalField("Kilo", 20, 400),
  bodyFatPct: decimalField("Yağ oranı", 1, 80),
  muscleKg: decimalField("Kas kütlesi", 5, 200),
  chestCm: decimalField("Göğüs", 30, 250),
  waistCm: decimalField("Bel", 30, 250),
  hipCm: decimalField("Kalça", 30, 250),
  armCm: decimalField("Kol", 10, 100),
  thighCm: decimalField("Bacak", 20, 150),
};
export const MEASUREMENT_KEYS = Object.keys(measurementShape) as (keyof typeof measurementShape)[];

export const progressEntrySchema = z
  .object({
    recordedOn: dateKeyField("Tarih").refine((v) => v <= todayKey(), { error: "Tarih gelecekte olamaz." }),
    ...measurementShape,
    note: optionalText("Not", 500),
  })
  .refine((d) => MEASUREMENT_KEYS.some((k) => d[k] !== undefined), {
    path: ["weightKg"],
    error: "En az bir ölçüm girmelisin.",
  });

// ───────────── Panel formları ─────────────

export const adminLoginSchema = z.object({
  email: emailField,
  password: z.string({ error: "Şifre zorunludur." }).min(1, { error: "Şifre zorunludur." }).max(200),
  next: z.string().max(200).optional(),
});

export const adminPasswordField = z
  .string({ error: "Yeni şifre zorunludur." })
  .min(1, { error: "Yeni şifre zorunludur.", abort: true })
  .min(ADMIN_PASSWORD_MIN, { error: `Şifre en az ${ADMIN_PASSWORD_MIN} karakter olmalıdır.` })
  .max(128, { error: "Şifre en fazla 128 karakter olabilir." });

export const adminChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, { error: "Mevcut şifre zorunludur." }).max(200),
    newPassword: adminPasswordField,
    confirmPassword: z.string({ error: "Şifre tekrarı zorunludur." }),
  })
  .refine((d) => d.newPassword === d.confirmPassword, { path: ["confirmPassword"], error: "Şifreler eşleşmiyor." })
  .refine((d) => d.newPassword !== d.currentPassword, { path: ["newPassword"], error: "Yeni şifre mevcut şifreden farklı olmalıdır." });

export const LEAD_STATUSES = ["NEW", "CONTACTED", "TRIAL_BOOKED", "TRIAL_DONE", "CONVERTED", "LOST"] as const;

export const leadUpdateSchema = z.object({
  id: idField,
  status: z.enum(LEAD_STATUSES, { error: "Geçersiz durum." }),
  staffNote: nullableText("Not", 2000),
});

export const GENDERS = ["FEMALE", "MALE", "OTHER"] as const;

export const memberBaseShape = {
  firstName: requiredText("Ad", 60),
  lastName: requiredText("Soyad", 60),
  phone: mobileField,
  email: nullableEmail,
  birthDate: z.preprocess(blankToNull, z.string().refine(isDateKey, { error: "Geçerli bir tarih seç." }).nullable()),
  gender: z.preprocess(blankToNull, z.enum(GENDERS).nullable()),
  trainerId: nullableId,
  notes: nullableText("İç not", 2000),
};

/** Üyelik ekleme (üye oluştururken isteğe bağlı) */
export const membershipShape = {
  planId: nullableId,
  planName: nullableText("Üyelik adı", 120),
  startsOn: z.preprocess(blankToUndefined, z.string().refine(isDateKey, { error: "Geçerli bir başlangıç tarihi seç." }).optional()),
  durationDays: nullableInt("Süre (gün)", 1, 1100),
  priceTl: tlToKurusField("Ücret"),
  membershipNote: nullableText("Not", 500),
};

export const memberCreateSchema = z.object({ ...memberBaseShape, ...membershipShape });
export const memberUpdateSchema = z.object({
  id: idField,
  ...memberBaseShape,
  disabled: checkbox,
});
export const membershipAddSchema = z.object({ memberId: idField, ...membershipShape });

export const leadConvertSchema = z.object({
  leadId: idField,
  firstName: requiredText("Ad", 60),
  lastName: requiredText("Soyad", 60),
  phone: mobileField,
  email: nullableEmail,
  ...membershipShape,
});

export const extendSchema = z.object({ membershipId: idField, days: intField("Gün", 1, 730) });
export const freezeSchema = z.object({ membershipId: idField, days: intField("Gün", 1, 180) });

export const adminProgressSchema = z
  .object({
    memberId: idField,
    recordedOn: dateKeyField("Tarih").refine((v) => v <= todayKey(), { error: "Tarih gelecekte olamaz." }),
    ...measurementShape,
    note: optionalText("Not", 500),
  })
  .refine((d) => MEASUREMENT_KEYS.some((k) => d[k] !== undefined), { path: ["weightKg"], error: "En az bir ölçüm girin." });

export const CLASS_COLORS = ["red", "white", "ink"] as const;

export const classTypeSchema = z.object({
  id: optionalId,
  name: requiredText("Ders adı", 80),
  slug: slugField,
  description: nullableText("Açıklama", 1000),
  color: z.preprocess(blankToNull, z.enum(CLASS_COLORS).nullable()),
  durationMin: intField("Süre (dk)", 10, 240, 50),
  capacity: intField("Kontenjan", 1, 200, 10),
  sortOrder: intField("Sıra", 0, 9999, 0),
  isActive: checkbox,
});

export const classSessionCreateSchema = z.object({
  classTypeId: idField,
  trainerId: nullableId,
  date: dateKeyField("Tarih"),
  time: timeKeyField("Saat"),
  durationMin: nullableInt("Süre (dk)", 10, 240),
  capacity: nullableInt("Kontenjan", 1, 200),
  repeatWeeks: intField("Tekrar (hafta)", 1, 26, 1),
});

export const SERVICE_ICONS = ["dumbbell", "trophy", "pilates", "heart", "apple", "flame", "activity"] as const;

export const serviceSchema = z.object({
  id: optionalId,
  title: requiredText("Başlık", 120),
  slug: slugField,
  summary: requiredText("Kısa açıklama", 300),
  body: requiredText("İçerik", 50_000),
  icon: z.preprocess(blankToNull, z.enum(SERVICE_ICONS, { error: "Geçerli bir ikon seçin." }).nullable()),
  coverId: nullableId,
  tags: goalTagsField,
  sortOrder: intField("Sıra", 0, 9999, 0),
  isPublished: checkbox,
});

export const trainerSchema = z.object({
  id: optionalId,
  name: requiredText("Ad soyad", 100),
  slug: slugField,
  title: requiredText("Unvan", 120),
  bio: nullableText("Biyografi", 10_000),
  photoId: nullableId,
  specialties: goalTagsField,
  certificates: linesField("Sertifikalar", 30, 200),
  instagramUrl: httpsUrlField("Instagram bağlantısı"),
  sortOrder: intField("Sıra", 0, 9999, 0),
  isPublished: checkbox,
});

export const PLAN_PERIODS = ["MONTHLY", "QUARTERLY", "SEMIANNUAL", "ANNUAL", "SESSION_PACK"] as const;

export const planSchema = z.object({
  id: optionalId,
  name: requiredText("Paket adı", 120),
  slug: slugField,
  period: z.enum(PLAN_PERIODS, { error: "Geçerli bir dönem seçin." }),
  durationDays: intField("Süre (gün)", 1, 1100),
  priceTl: tlToKurusField("Fiyat"),
  oldPriceTl: tlToKurusField("Eski fiyat"),
  features: linesField("Özellikler", 20, 200),
  tags: goalTagsField,
  isFeatured: checkbox,
  isPublished: checkbox,
  sortOrder: intField("Sıra", 0, 9999, 0),
});

export const transformationSchema = z
  .object({
    id: optionalId,
    displayName: requiredText("Görünen ad", 60),
    headline: requiredText("Başlık", 120),
    story: nullableText("Hikâye", 5000),
    durationWeeks: nullableInt("Süre (hafta)", 1, 520),
    beforeId: z.string({ error: "Önce fotoğrafı zorunludur." }).trim().min(1, { error: "Önce fotoğrafı zorunludur." }).pipe(idField),
    afterId: z.string({ error: "Sonra fotoğrafı zorunludur." }).trim().min(1, { error: "Sonra fotoğrafı zorunludur." }).pipe(idField),
    tags: goalTagsField,
    consentConfirmed: checkbox,
    isPublished: checkbox,
    sortOrder: intField("Sıra", 0, 9999, 0),
  })
  .refine((d) => !d.isPublished || d.consentConfirmed, {
    path: ["isPublished"],
    error: "Üyenin yazılı açık rızası onaylanmadan dönüşüm yayınlanamaz.",
  });

export const testimonialSchema = z.object({
  id: optionalId,
  name: requiredText("İsim", 80),
  role: nullableText("Rol", 60),
  content: requiredText("Yorum", 1500),
  rating: nullableInt("Puan", 1, 5),
  sortOrder: intField("Sıra", 0, 9999, 0),
  isPublished: checkbox,
});

export const faqSchema = z.object({
  id: optionalId,
  question: requiredText("Soru", 250),
  answer: requiredText("Cevap", 5000),
  sortOrder: intField("Sıra", 0, 9999, 0),
  isPublished: checkbox,
});

export const galleryItemSchema = z.object({
  id: optionalId,
  mediaId: z.string({ error: "Görsel/video seçin." }).trim().min(1, { error: "Görsel/video seçin." }).pipe(idField),
  caption: nullableText("Açıklama", 200),
  category: nullableText("Kategori", 40),
  sortOrder: intField("Sıra", 0, 9999, 0),
  isPublished: checkbox,
});

export const postSchema = z.object({
  id: optionalId,
  title: requiredText("Başlık", 160),
  slug: slugField,
  excerpt: requiredText("Özet", 400),
  body: requiredText("İçerik", 100_000),
  coverId: nullableId,
  category: nullableText("Kategori", 40),
  authorName: z.preprocess((v) => (typeof v === "string" && v.trim() ? v : "Demirezen Gym"), requiredText("Yazar", 80)),
  isPublished: checkbox,
  seoTitle: nullableText("SEO başlığı", 70),
  seoDescription: nullableText("SEO açıklaması", 170),
});

const MAP_EMBED_RE = /^https:\/\/www\.google\.com\/maps\/embed\?[^\s<>"']+$/;

export const settingsSchema = z.object({
  heroTitle: requiredText("Hero başlığı", 60),
  heroSubtitle: requiredText("Hero alt başlığı", 200),
  heroImageId: nullableId,
  heroVideoId: nullableId,
  aboutTitle: nullableText("Hakkımızda başlığı", 120),
  aboutBody: nullableText("Hakkımızda metni", 20_000),
  aboutVideoId: nullableId,
  founderBody: nullableText("Kurucu metni", 20_000),
  founderQuote: nullableText("Kurucunun sözü", 200),
  phone: z.preprocess(
    blankToNull,
    z.string().trim().max(25).regex(/^[\d\s()+\-]+$/, { error: "Geçerli bir telefon numarası girin." }).nullable(),
  ),
  whatsapp: nullableMobile,
  email: nullableEmail,
  address: requiredText("Adres", 300),
  mapEmbedUrl: z.preprocess(
    blankToNull,
    z
      .string()
      .trim()
      .max(2000)
      .refine((v) => MAP_EMBED_RE.test(v), { error: "Yalnızca https://www.google.com/maps/embed?… biçiminde harita adresi kabul edilir." })
      .nullable(),
  ),
  instagramUrl: httpsUrlField("Instagram"),
  youtubeUrl: httpsUrlField("YouTube"),
  tiktokUrl: httpsUrlField("TikTok"),
  referralEnabled: checkbox,
  referralRewardText: requiredText("Davet eden ödülü", 160),
  referralFriendText: requiredText("Arkadaş avantajı", 160),
  seoDescription: nullableText("SEO açıklaması", 170),
  statValue: z.array(z.string().trim().max(12)).max(4).default([]),
  statLabel: z.array(z.string().trim().max(40)).max(4).default([]),
  hourDays: z.array(z.string().trim().max(40)).max(7).default([]),
  hourOpen: z.array(z.string().trim().max(5)).max(7).default([]),
  hourClose: z.array(z.string().trim().max(5)).max(7).default([]),
});

export const staffCreateSchema = z.object({
  name: requiredText("Ad soyad", 100),
  email: emailField,
  role: z.enum(["OWNER", "STAFF"]),
  password: adminPasswordField,
});

export const staffUpdateSchema = z.object({
  id: idField,
  name: requiredText("Ad soyad", 100),
  role: z.enum(["OWNER", "STAFF"]),
  isActive: checkbox,
});

export const mediaUpdateSchema = z.object({
  id: idField,
  alt: z.string().trim().max(200, { error: "Alt metin en fazla 200 karakter olabilir." }).default(""),
  posterId: nullableId,
});

// ───────────── FormData yardımcıları ─────────────

/** FormData → düz nesne (tek değerli alanlar; File'lar yok sayılır). `multi` dizisindeki alanlar dizi olur. */
export function formDataToObject(formData: FormData, multi: string[] = []): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of multi) out[key] = [];
  for (const [key, value] of formData.entries()) {
    if (typeof value !== "string") continue;
    if (key.startsWith("$ACTION")) continue;
    if (multi.includes(key)) (out[key] as string[]).push(value);
    else out[key] = value;
  }
  return out;
}

/** zod hatası → { alan: [mesajlar] } */
export function toFieldErrors(error: z.ZodError): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length ? String(issue.path[0]) : "_form";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}
