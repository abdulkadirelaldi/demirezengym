"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { uniqueSlug } from "@/lib/slug";
import { postSchema } from "@/lib/validation";
import { audit } from "@/server/audit";
import { TAGS } from "@/server/cache-tags";
import { FAILED, formId, invalidate, isUniqueViolation, NOT_FOUND, parseForm, type PanelActionState } from "@/server/panel-helpers";

const SLUG_TAKEN: PanelActionState = { ok: false, message: "Bu adres (slug) başka bir yazıda kullanılıyor.", fieldErrors: { slug: ["Bu adres kullanılıyor."] } };

export async function savePostAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(postSchema, formData);
  if (!p.ok) return p.state;
  const { id, slug: slugInput, ...data } = p.data;
  if (data.coverId) {
    const m = await db.media.findUnique({ where: { id: data.coverId }, select: { kind: true } });
    if (m?.kind !== "IMAGE") return { ok: false, message: "Kapak görseli geçersiz.", fieldErrors: { coverId: ["Geçersiz görsel."] } };
  }
  const taken = async (c: string) => (await db.post.count({ where: { slug: c, ...(id ? { NOT: { id } } : {}) } })) > 0;
  const current = id ? await db.post.findUnique({ where: { id }, select: { slug: true, publishedAt: true } }) : null;
  if (id && !current) return { ok: false, message: NOT_FOUND };
  let slug: string;
  if (slugInput) {
    if (await taken(slugInput)) return SLUG_TAKEN;
    slug = slugInput;
  } else {
    slug = current?.slug ?? (await uniqueSlug(data.title, taken));
  }
  // İlk yayında tarih atanır; taslağa alınca korunur.
  const publishedAt = data.isPublished ? (current?.publishedAt ?? new Date()) : (current?.publishedAt ?? null);
  let savedId: string;
  try {
    savedId = id
      ? (await db.post.update({ where: { id }, data: { ...data, slug, publishedAt } })).id
      : (await db.post.create({ data: { ...data, slug, publishedAt } })).id;
  } catch (err) {
    return isUniqueViolation(err) ? SLUG_TAKEN : { ok: false, message: FAILED };
  }
  await audit(admin.id, id ? "post.update" : "post.create", { type: "Post", id: savedId }, { published: data.isPublished });
  invalidate(TAGS.posts);
  if (!id) redirect(`/panel/blog/${savedId}?kaydedildi=1`);
  return { ok: true, message: data.isPublished ? "Kaydedildi ve yayında." : "Kaydedildi (taslak)." };
}

export async function deletePostAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = formId(formData);
  if (!id) return;
  const r = await db.post.deleteMany({ where: { id } });
  if (r.count) await audit(admin.id, "post.delete", { type: "Post", id });
  invalidate(TAGS.posts);
  redirect("/panel/blog?silindi=1");
}
