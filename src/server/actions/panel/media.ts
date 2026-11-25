"use server";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { deletePublicFiles, mediaFileKeys } from "@/lib/media";
import { mediaUpdateSchema } from "@/lib/validation";
import { audit } from "@/server/audit";
import { MEDIA_DEPENDENT_TAGS } from "@/server/cache-tags";
import { mediaUsage } from "@/server/media-usage";
import { formId, invalidate, NOT_FOUND, parseForm, type PanelActionState } from "@/server/panel-helpers";

/** Alt metin ve (video için) kapak görseli. */
export async function updateMediaAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(mediaUpdateSchema, formData);
  if (!p.ok) return p.state;
  const m = await db.media.findUnique({ where: { id: p.data.id }, select: { kind: true } });
  if (!m) return { ok: false, message: NOT_FOUND };
  let posterId: string | null = null;
  if (m.kind === "VIDEO" && p.data.posterId) {
    const poster = await db.media.findUnique({ where: { id: p.data.posterId }, select: { kind: true } });
    if (poster?.kind !== "IMAGE") return { ok: false, message: "Kapak bir görsel olmalı.", fieldErrors: { posterId: ["Görsel seçin."] } };
    posterId = p.data.posterId;
  }
  await db.media.update({ where: { id: p.data.id }, data: { alt: p.data.alt, ...(m.kind === "VIDEO" ? { posterId } : {}) } });
  await audit(admin.id, "media.update", { type: "Media", id: p.data.id });
  invalidate(...MEDIA_DEPENDENT_TAGS);
  return { ok: true, message: "Kaydedildi." };
}

/** Silme: yalnızca OWNER; herhangi bir yerde kullanılıyorsa engellenir. */
export async function deleteMediaAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin("OWNER");
  const id = formId(formData);
  if (!id) return { ok: false, message: NOT_FOUND };
  const m = await db.media.findUnique({ where: { id }, select: { id: true, storageKey: true, variants: true } });
  if (!m) return { ok: false, message: NOT_FOUND };
  const usage = await mediaUsage(m);
  if (usage.length) {
    return { ok: false, message: `Bu dosya kullanılıyor (${usage.map((u) => u.label).slice(0, 3).join(", ")}${usage.length > 3 ? "…" : ""}). Önce oradan kaldırın.` };
  }
  await db.media.delete({ where: { id } });
  await deletePublicFiles(mediaFileKeys(m));
  await audit(admin.id, "media.delete", { type: "Media", id });
  invalidate(...MEDIA_DEPENDENT_TAGS);
  return { ok: true, message: "Dosya silindi." };
}
