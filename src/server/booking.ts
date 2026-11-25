import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { canAttendOn } from "@/lib/membership";
import { istanbulDateKey } from "@/lib/time";
import { membershipKeys } from "@/server/members";

export const BOOK_CUTOFF_MS = 30 * 60 * 1000; // ders başlamadan en az 30 dk önce
export const CANCEL_CUTOFF_MS = 2 * 60 * 60 * 1000; // iptal: başlangıca ≥ 2 saat

export type ReserveResult = { ok: true; message: string } | { ok: false; message: string; code: string };

/**
 * Rezervasyon — tek transaction:
 * 1) ClassSession satırı `FOR UPDATE` ile kilitlenir → aynı derse eşzamanlı istekler sıraya girer;
 * 2) durum, zaman, üyelik ve kapasite kontrol edilir;
 * 3) @@unique([sessionId, memberId]) çift kaydı engeller (iptal edilmiş kayıt yeniden etkinleştirilir).
 * Son boş yere aynı anda gelen iki istekten yalnızca biri başarılı olur.
 */
export async function reserveSpot(memberId: string, sessionId: string, now = Date.now()): Promise<ReserveResult> {
  try {
    return await db.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "ClassSession" WHERE "id" = ${sessionId} FOR UPDATE`;
      if (!locked.length) return { ok: false, code: "not_found", message: "Ders bulunamadı." };
      const s = await tx.classSession.findUniqueOrThrow({ where: { id: sessionId }, include: { classType: { select: { isActive: true } } } });
      if (s.status !== "SCHEDULED" || !s.classType.isActive) {
        return { ok: false, code: "closed", message: "Bu ders iptal edildi veya artık rezervasyona açık değil." };
      }
      if (s.startsAt.getTime() - now < BOOK_CUTOFF_MS) {
        return { ok: false, code: "too_late", message: "Derse 30 dakikadan az kaldığı için rezervasyon kapandı." };
      }
      const member = await tx.member.findUnique({ where: { id: memberId }, select: { status: true } });
      if (!member || member.status === "DISABLED") {
        return { ok: false, code: "member", message: "Hesabın rezervasyona kapalı. Lütfen salonla iletişime geç." };
      }
      const memberships = (await tx.membership.findMany({ where: { memberId } })).map(membershipKeys);
      if (!canAttendOn(memberships, istanbulDateKey(s.startsAt))) {
        return { ok: false, code: "membership", message: "Ders tarihinde aktif (dondurulmamış) bir üyeliğin yok. Lütfen salonla iletişime geç." };
      }
      const existing = await tx.classBooking.findUnique({ where: { sessionId_memberId: { sessionId, memberId } } });
      if (existing && existing.status !== "CANCELLED") return { ok: false, code: "duplicate", message: "Bu derse zaten rezervasyonun var." };
      const taken = await tx.classBooking.count({ where: { sessionId, status: { in: ["BOOKED", "ATTENDED"] } } });
      if (taken >= s.capacity) return { ok: false, code: "full", message: "Üzgünüz, bu derste boş yer kalmadı." };
      if (existing) {
        await tx.classBooking.update({ where: { id: existing.id }, data: { status: "BOOKED", cancelledAt: null, createdAt: new Date(now) } });
      } else {
        await tx.classBooking.create({ data: { sessionId, memberId } });
      }
      return { ok: true, message: "Rezervasyonun yapıldı. Görüşmek üzere!" };
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { ok: false, code: "duplicate", message: "Bu derse zaten rezervasyonun var." };
    }
    throw err;
  }
}

/** Üyenin kendi rezervasyonunu iptal (başlangıca ≥ 2 saat). memberId koşulu IDOR'u engeller. */
export async function cancelOwnBooking(memberId: string, bookingId: string, now = Date.now()): Promise<ReserveResult> {
  const b = await db.classBooking.findFirst({ where: { id: bookingId, memberId }, include: { session: { select: { startsAt: true } } } });
  if (!b || b.status !== "BOOKED") return { ok: false, code: "not_found", message: "Rezervasyon bulunamadı." };
  if (b.session.startsAt.getTime() - now < CANCEL_CUTOFF_MS) {
    return { ok: false, code: "too_late", message: "Derse 2 saatten az kaldığı için iptal edilemez. Lütfen salonu ara." };
  }
  const r = await db.classBooking.updateMany({ where: { id: b.id, memberId, status: "BOOKED" }, data: { status: "CANCELLED", cancelledAt: new Date(now) } });
  if (r.count !== 1) return { ok: false, code: "not_found", message: "Rezervasyon bulunamadı." };
  return { ok: true, message: "Rezervasyonun iptal edildi." };
}
