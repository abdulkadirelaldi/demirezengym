"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { uniqueSlug } from "@/lib/slug";
import {
  faqSchema, galleryItemSchema, planSchema, serviceSchema, testimonialSchema, trainerSchema, transformationSchema,
} from "@/lib/validation";
import { audit } from "@/server/audit";
import { TAGS } from "@/server/cache-tags";
import { FAILED, formId, formString, invalidate, isUniqueViolation, NOT_FOUND, parseForm, type PanelActionState } from "@/server/panel-helpers";

const SLUG_TAKEN: PanelActionState = { ok: false, message: "Bu adres (slug) kullanılıyor.", fieldErrors: { slug: ["Bu adres kullanılıyor."] } };
const TAG_FIELDS = ["tags", "specialties"];

/** Slug: verildiyse benzersizlik kontrolü; verilmediyse mevcut korunur ya da addan üretilir. */
async function resolveSlug(
  input: string | undefined,
  base: string,
  current: string | undefined,
  taken: (c: string) => Promise<boolean>,
): Promise<string | null> {
  if (input) return (await taken(input)) ? null : input;
  return current ?? uniqueSlug(base, taken);
}

async function assertMediaKind(id: string | null | undefined, kind: "IMAGE" | "VIDEO"): Promise<boolean> {
  if (!id) return true;
  const m = await db.media.findUnique({ where: { id }, select: { kind: true } });
  return m?.kind === kind;
}
const WRONG_MEDIA = (field: string): PanelActionState => ({ ok: false, message: "Seçilen medya bulunamadı veya türü uygun değil.", fieldErrors: { [field]: ["Geçersiz medya."] } });

// ───────────── Hizmetler ─────────────

export async function saveServiceAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(serviceSchema, formData, TAG_FIELDS);
  if (!p.ok) return p.state;
  const { id, slug: slugInput, ...data } = p.data;
  if (!(await assertMediaKind(data.coverId, "IMAGE"))) return WRONG_MEDIA("coverId");
  const current = id ? await db.service.findUnique({ where: { id }, select: { slug: true } }) : null;
  if (id && !current) return { ok: false, message: NOT_FOUND };
  const slug = await resolveSlug(slugInput, data.title, current?.slug, async (c) => (await db.service.count({ where: { slug: c, ...(id ? { NOT: { id } } : {}) } })) > 0);
  if (!slug) return SLUG_TAKEN;
  let savedId: string;
  try {
    savedId = id
      ? (await db.service.update({ where: { id }, data: { ...data, slug } })).id
      : (await db.service.create({ data: { ...data, slug } })).id;
  } catch (err) {
    return isUniqueViolation(err) ? SLUG_TAKEN : { ok: false, message: FAILED };
  }
  await audit(admin.id, id ? "service.update" : "service.create", { type: "Service", id: savedId });
  invalidate(TAGS.services);
  if (!id) redirect(`/panel/icerik/hizmetler/${savedId}?kaydedildi=1`);
  return { ok: true, message: "Kaydedildi." };
}

// ───────────── Eğitmenler ─────────────

export async function saveTrainerAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(trainerSchema, formData, TAG_FIELDS);
  if (!p.ok) return p.state;
  const { id, slug: slugInput, ...data } = p.data;
  if (!(await assertMediaKind(data.photoId, "IMAGE"))) return WRONG_MEDIA("photoId");
  const current = id ? await db.trainer.findUnique({ where: { id }, select: { slug: true } }) : null;
  if (id && !current) return { ok: false, message: NOT_FOUND };
  const slug = await resolveSlug(slugInput, data.name, current?.slug, async (c) => (await db.trainer.count({ where: { slug: c, ...(id ? { NOT: { id } } : {}) } })) > 0);
  if (!slug) return SLUG_TAKEN;
  let savedId: string;
  try {
    savedId = id
      ? (await db.trainer.update({ where: { id }, data: { ...data, slug } })).id
      : (await db.trainer.create({ data: { ...data, slug } })).id;
  } catch (err) {
    return isUniqueViolation(err) ? SLUG_TAKEN : { ok: false, message: FAILED };
  }
  await audit(admin.id, id ? "trainer.update" : "trainer.create", { type: "Trainer", id: savedId });
  invalidate(TAGS.trainers, TAGS.schedule);
  if (!id) redirect(`/panel/icerik/egitmenler/${savedId}?kaydedildi=1`);
  return { ok: true, message: "Kaydedildi." };
}

// ───────────── Paketler ─────────────

export async function savePlanAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(planSchema, formData, TAG_FIELDS);
  if (!p.ok) return p.state;
  const { id, slug: slugInput, priceTl, oldPriceTl, ...rest } = p.data;
  const data = { ...rest, priceKurus: priceTl, oldPriceKurus: oldPriceTl };
  const current = id ? await db.plan.findUnique({ where: { id }, select: { slug: true } }) : null;
  if (id && !current) return { ok: false, message: NOT_FOUND };
  const slug = await resolveSlug(slugInput, data.name, current?.slug, async (c) => (await db.plan.count({ where: { slug: c, ...(id ? { NOT: { id } } : {}) } })) > 0);
  if (!slug) return SLUG_TAKEN;
  let savedId: string;
  try {
    savedId = id
      ? (await db.plan.update({ where: { id }, data: { ...data, slug } })).id
      : (await db.plan.create({ data: { ...data, slug } })).id;
  } catch (err) {
    return isUniqueViolation(err) ? SLUG_TAKEN : { ok: false, message: FAILED };
  }
  await audit(admin.id, id ? "plan.update" : "plan.create", { type: "Plan", id: savedId });
  invalidate(TAGS.plans);
  if (!id) redirect(`/panel/icerik/paketler/${savedId}?kaydedildi=1`);
  return { ok: true, message: "Kaydedildi." };
}

// ───────────── Dönüşümler (rıza onayı olmadan yayınlanamaz) ─────────────

export async function saveTransformationAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(transformationSchema, formData, TAG_FIELDS);
  if (!p.ok) return p.state;
  const { id, ...data } = p.data;
  if (!(await assertMediaKind(data.beforeId, "IMAGE"))) return WRONG_MEDIA("beforeId");
  if (!(await assertMediaKind(data.afterId, "IMAGE"))) return WRONG_MEDIA("afterId");
  // Sunucu tarafında da zorlanır: rıza yoksa yayın kapalı.
  const safe = { ...data, isPublished: data.isPublished && data.consentConfirmed };
  let savedId: string;
  try {
    savedId = id
      ? (await db.transformation.update({ where: { id }, data: safe })).id
      : (await db.transformation.create({ data: safe })).id;
  } catch {
    return { ok: false, message: FAILED };
  }
  await audit(admin.id, id ? "transformation.update" : "transformation.create", { type: "Transformation", id: savedId }, { published: safe.isPublished, consent: safe.consentConfirmed });
  invalidate(TAGS.transformations);
  if (!id) redirect(`/panel/icerik/donusumler/${savedId}?kaydedildi=1`);
  return { ok: true, message: "Kaydedildi." };
}

// ───────────── Yorumlar / SSS / Galeri ─────────────

export async function saveTestimonialAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(testimonialSchema, formData);
  if (!p.ok) return p.state;
  const { id, ...data } = p.data;
  const savedId = id ? (await db.testimonial.update({ where: { id }, data })).id : (await db.testimonial.create({ data })).id;
  await audit(admin.id, id ? "testimonial.update" : "testimonial.create", { type: "Testimonial", id: savedId });
  invalidate(TAGS.testimonials);
  if (!id) redirect(`/panel/icerik/yorumlar/${savedId}?kaydedildi=1`);
  return { ok: true, message: "Kaydedildi." };
}

export async function saveFaqAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(faqSchema, formData);
  if (!p.ok) return p.state;
  const { id, ...data } = p.data;
  const savedId = id ? (await db.faq.update({ where: { id }, data })).id : (await db.faq.create({ data })).id;
  await audit(admin.id, id ? "faq.update" : "faq.create", { type: "Faq", id: savedId });
  invalidate(TAGS.faqs);
  if (!id) redirect(`/panel/icerik/sss/${savedId}?kaydedildi=1`);
  return { ok: true, message: "Kaydedildi." };
}

export async function saveGalleryItemAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(galleryItemSchema, formData);
  if (!p.ok) return p.state;
  const { id, ...data } = p.data;
  if (!(await db.media.findUnique({ where: { id: data.mediaId }, select: { id: true } }))) return WRONG_MEDIA("mediaId");
  const savedId = id ? (await db.galleryItem.update({ where: { id }, data })).id : (await db.galleryItem.create({ data })).id;
  await audit(admin.id, id ? "gallery.update" : "gallery.create", { type: "GalleryItem", id: savedId });
  invalidate(TAGS.gallery);
  if (!id) redirect(`/panel/icerik/galeri/${savedId}?kaydedildi=1`);
  return { ok: true, message: "Kaydedildi." };
}

// ───────────── Ortak: silme ve sıralama ─────────────

const KINDS = {
  service: { tag: TAGS.services, list: "/panel/icerik/hizmetler" },
  trainer: { tag: TAGS.trainers, list: "/panel/icerik/egitmenler" },
  plan: { tag: TAGS.plans, list: "/panel/icerik/paketler" },
  transformation: { tag: TAGS.transformations, list: "/panel/icerik/donusumler" },
  testimonial: { tag: TAGS.testimonials, list: "/panel/icerik/yorumlar" },
  faq: { tag: TAGS.faqs, list: "/panel/icerik/sss" },
  gallery: { tag: TAGS.gallery, list: "/panel/icerik/galeri" },
} as const;
type Kind = keyof typeof KINDS;
const isKind = (v: string): v is Kind => v in KINDS;

async function deleteOne(kind: Kind, id: string): Promise<number> {
  switch (kind) {
    case "service": return (await db.service.deleteMany({ where: { id } })).count;
    case "trainer": return (await db.trainer.deleteMany({ where: { id } })).count;
    case "plan": return (await db.plan.deleteMany({ where: { id } })).count;
    case "transformation": return (await db.transformation.deleteMany({ where: { id } })).count;
    case "testimonial": return (await db.testimonial.deleteMany({ where: { id } })).count;
    case "faq": return (await db.faq.deleteMany({ where: { id } })).count;
    case "gallery": return (await db.galleryItem.deleteMany({ where: { id } })).count;
  }
}

export async function deleteContentAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const kind = formString(formData, "kind", 20);
  const id = formId(formData);
  if (!id || !isKind(kind)) return;
  const n = await deleteOne(kind, id);
  if (n) await audit(admin.id, `${kind}.delete`, { type: kind, id });
  invalidate(KINDS[kind].tag, ...(kind === "trainer" ? [TAGS.schedule] : []));
  redirect(`${KINDS[kind].list}?silindi=1`);
}

async function orderedIds(kind: Kind): Promise<string[]> {
  const orderBy = [{ sortOrder: "asc" as const }, { createdAt: "asc" as const }];
  const sel = { select: { id: true }, orderBy };
  switch (kind) {
    case "service": return (await db.service.findMany(sel)).map((r) => r.id);
    case "trainer": return (await db.trainer.findMany(sel)).map((r) => r.id);
    case "plan": return (await db.plan.findMany(sel)).map((r) => r.id);
    case "transformation": return (await db.transformation.findMany(sel)).map((r) => r.id);
    case "testimonial": return (await db.testimonial.findMany(sel)).map((r) => r.id);
    case "faq": return (await db.faq.findMany(sel)).map((r) => r.id);
    case "gallery": return (await db.galleryItem.findMany(sel)).map((r) => r.id);
  }
}

function setOrder(kind: Kind, id: string, sortOrder: number) {
  const args = { where: { id }, data: { sortOrder } };
  switch (kind) {
    case "service": return db.service.update(args);
    case "trainer": return db.trainer.update(args);
    case "plan": return db.plan.update(args);
    case "transformation": return db.transformation.update(args);
    case "testimonial": return db.testimonial.update(args);
    case "faq": return db.faq.update(args);
    case "gallery": return db.galleryItem.update(args);
  }
}

/** Yukarı/aşağı taşı: tüm liste 10'ar aralıkla yeniden numaralanır. */
export async function moveContentAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const kind = formString(formData, "kind", 20);
  const id = formId(formData);
  const dir = formString(formData, "dir", 5);
  if (!id || !isKind(kind) || (dir !== "up" && dir !== "down")) return;
  const ids = await orderedIds(kind);
  const i = ids.indexOf(id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  await db.$transaction(ids.map((x, idx) => setOrder(kind, x, idx * 10)));
  await audit(admin.id, `${kind}.reorder`, { type: kind, id });
  invalidate(KINDS[kind].tag);
}
