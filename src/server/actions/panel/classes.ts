"use server";
import { randomUUID } from "node:crypto";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { uniqueSlug } from "@/lib/slug";
import { addDaysToKey, istanbulToUtc } from "@/lib/time";
import { classSessionCreateSchema, classTypeSchema } from "@/lib/validation";
import { audit } from "@/server/audit";
import { TAGS } from "@/server/cache-tags";
import { FAILED, formId, formString, invalidate, isUniqueViolation, NOT_FOUND, parseForm, type PanelActionState } from "@/server/panel-helpers";

export async function saveClassTypeAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(classTypeSchema, formData);
  if (!p.ok) return p.state;
  const { id, slug: slugInput, ...data } = p.data;
  const taken = async (c: string) => (await db.classType.count({ where: { slug: c, ...(id ? { NOT: { id } } : {}) } })) > 0;
  try {
    const slug = slugInput ?? (id ? (await db.classType.findUnique({ where: { id }, select: { slug: true } }))?.slug : undefined) ?? (await uniqueSlug(data.name, taken));
    if (slugInput && (await taken(slugInput))) return { ok: false, message: "Bu adres kullanılıyor.", fieldErrors: { slug: ["Bu adres kullanılıyor."] } };
    const saved = id
      ? await db.classType.update({ where: { id }, data: { ...data, slug } })
      : await db.classType.create({ data: { ...data, slug } });
    await audit(admin.id, id ? "classType.update" : "classType.create", { type: "ClassType", id: saved.id });
  } catch (err) {
    if (isUniqueViolation(err)) return { ok: false, message: "Bu adres kullanılıyor.", fieldErrors: { slug: ["Bu adres kullanılıyor."] } };
    return { ok: false, message: FAILED };
  }
  invalidate(TAGS.schedule);
  return { ok: true, message: "Ders tipi kaydedildi." };
}

export async function deleteClassTypeAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = formId(formData);
  if (!id) return;
  // Rezervasyonlu geçmiş/gelecek dersler varsa silmek yerine pasife alınır (kayıtlar korunsun).
  const used = await db.classBooking.count({ where: { session: { classTypeId: id } } });
  if (used) await db.classType.update({ where: { id }, data: { isActive: false } });
  else await db.classType.deleteMany({ where: { id } });
  await audit(admin.id, used ? "classType.deactivate" : "classType.delete", { type: "ClassType", id });
  invalidate(TAGS.schedule);
}

/** Ders oturumu oluştur; repeatWeeks > 1 ise aynı gün/saatte N hafta (seriesId ile gruplanır). */
export async function createSessionsAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(classSessionCreateSchema, formData);
  if (!p.ok) return p.state;
  const d = p.data;
  const type = await db.classType.findUnique({ where: { id: d.classTypeId } });
  if (!type) return { ok: false, message: "Ders tipi bulunamadı.", fieldErrors: { classTypeId: ["Ders tipi seçin."] } };
  const duration = d.durationMin ?? type.durationMin;
  const capacity = d.capacity ?? type.capacity;
  const seriesId = d.repeatWeeks > 1 ? randomUUID().replace(/-/g, "").slice(0, 24) : null;
  const rows = [];
  for (let w = 0; w < d.repeatWeeks; w++) {
    const start = istanbulToUtc(addDaysToKey(d.date, w * 7), d.time);
    if (!start) return { ok: false, message: "Geçersiz tarih/saat.", fieldErrors: { date: ["Geçersiz tarih."] } };
    rows.push({ classTypeId: type.id, trainerId: d.trainerId, startsAt: start, endsAt: new Date(start.getTime() + duration * 60_000), capacity, seriesId });
  }
  if (rows[0].startsAt.getTime() < Date.now() - 60 * 60_000) {
    return { ok: false, message: "Geçmiş bir tarihe ders oluşturulamaz.", fieldErrors: { date: ["Tarih geçmişte."] } };
  }
  const r = await db.classSession.createMany({ data: rows });
  await audit(admin.id, "classSession.create", { type: "ClassType", id: type.id }, { count: r.count, seriesId });
  invalidate(TAGS.schedule);
  return { ok: true, message: r.count > 1 ? `${r.count} ders oluşturuldu (haftalık tekrar).` : "Ders oluşturuldu." };
}

/** İptal: scope=series ise bu ve sonraki seri dersleri. Rezervasyonlar da iptal edilir. */
export async function cancelSessionAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = formId(formData);
  if (!id) return;
  const s = await db.classSession.findUnique({ where: { id } });
  if (!s) return;
  const series = formString(formData, "scope", 10) === "series" && s.seriesId;
  const where = series ? { seriesId: s.seriesId, startsAt: { gte: s.startsAt }, status: "SCHEDULED" as const } : { id };
  const ids = (await db.classSession.findMany({ where, select: { id: true } })).map((x) => x.id);
  await db.$transaction([
    db.classSession.updateMany({ where: { id: { in: ids } }, data: { status: "CANCELLED" } }),
    db.classBooking.updateMany({ where: { sessionId: { in: ids }, status: "BOOKED" }, data: { status: "CANCELLED", cancelledAt: new Date() } }),
  ]);
  await audit(admin.id, "classSession.cancel", { type: "ClassSession", id }, { count: ids.length });
  invalidate(TAGS.schedule);
}

export async function restoreSessionAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = formId(formData);
  if (!id) return;
  const r = await db.classSession.updateMany({ where: { id, status: "CANCELLED", startsAt: { gt: new Date() } }, data: { status: "SCHEDULED" } });
  if (r.count) await audit(admin.id, "classSession.restore", { type: "ClassSession", id });
  invalidate(TAGS.schedule);
}

/** Kontenjan / eğitmen düzenleme */
export async function updateSessionAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const id = formId(formData);
  if (!id) return { ok: false, message: NOT_FOUND };
  const capacity = Number(formString(formData, "capacity", 5));
  const trainerId = formId(formData, "trainerId");
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 200) return { ok: false, message: "Kontenjan 1–200 olmalı.", fieldErrors: { capacity: ["1–200 arası."] } };
  const booked = await db.classBooking.count({ where: { sessionId: id, status: { in: ["BOOKED", "ATTENDED"] } } });
  if (capacity < booked) return { ok: false, message: `Kontenjan mevcut rezervasyon sayısından (${booked}) az olamaz.`, fieldErrors: { capacity: ["Rezervasyondan az."] } };
  await db.classSession.update({ where: { id }, data: { capacity, trainerId } });
  await audit(admin.id, "classSession.update", { type: "ClassSession", id }, { capacity });
  invalidate(TAGS.schedule);
  return { ok: true, message: "Ders güncellendi." };
}

/** Yoklama: ATTENDED / NO_SHOW / BOOKED (geri al) */
export async function setAttendanceAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = formId(formData, "bookingId");
  const status = formData.get("status");
  if (!id || (status !== "ATTENDED" && status !== "NO_SHOW" && status !== "BOOKED")) return;
  const r = await db.classBooking.updateMany({ where: { id, status: { in: ["BOOKED", "ATTENDED", "NO_SHOW"] } }, data: { status } });
  if (r.count) await audit(admin.id, "booking.attendance", { type: "ClassBooking", id }, { status });
  invalidate(TAGS.schedule);
}

/** Personel üye adına rezervasyon (kapasite + kilit, üye portalıyla aynı kural; zaman sınırı yok). */
export async function adminBookAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const sessionId = formId(formData, "sessionId");
  const memberId = formId(formData, "memberId");
  if (!sessionId || !memberId) return { ok: false, message: "Üye seçin.", fieldErrors: { memberId: ["Üye seçin."] } };
  const res = await db.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ capacity: number; status: string }[]>`SELECT "capacity", "status" FROM "ClassSession" WHERE "id" = ${sessionId} FOR UPDATE`;
    if (!locked.length || locked[0].status !== "SCHEDULED") return "Ders bulunamadı veya iptal.";
    const taken = await tx.classBooking.count({ where: { sessionId, status: { in: ["BOOKED", "ATTENDED"] } } });
    if (taken >= locked[0].capacity) return "Kontenjan dolu.";
    const existing = await tx.classBooking.findUnique({ where: { sessionId_memberId: { sessionId, memberId } } });
    if (existing && existing.status !== "CANCELLED") return "Üyenin bu derste zaten rezervasyonu var.";
    if (existing) await tx.classBooking.update({ where: { id: existing.id }, data: { status: "BOOKED", cancelledAt: null } });
    else await tx.classBooking.create({ data: { sessionId, memberId } });
    return null;
  });
  if (res) return { ok: false, message: res };
  await audit(admin.id, "booking.admin_create", { type: "ClassSession", id: sessionId });
  invalidate(TAGS.schedule);
  return { ok: true, message: "Rezervasyon eklendi." };
}

export async function adminCancelBookingAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = formId(formData, "bookingId");
  if (!id) return;
  const r = await db.classBooking.updateMany({ where: { id, status: "BOOKED" }, data: { status: "CANCELLED", cancelledAt: new Date() } });
  if (r.count) await audit(admin.id, "booking.admin_cancel", { type: "ClassBooking", id });
  invalidate(TAGS.schedule);
}

