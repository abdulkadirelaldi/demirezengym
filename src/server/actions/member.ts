"use server";
// SÖZLEŞME — imzalar sabittir. Giriş/şifre işlemleri hariç hepsi requireMember() ile korunur.
// Her yazma işleminde memberId = oturumdaki üye (IDOR önlemi).
import { updateTag } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { cancelOwnBooking, reserveSpot } from "@/server/booking";
import { cookieOptions, deleteCookieOptions, MEMBER_SESSION_COOKIE, MEMBER_SESSION_TTL_MS } from "@/lib/auth/constants";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { safeNextPath } from "@/lib/auth/redirect";
import { db } from "@/lib/db";
import { passwordResetEmail, sendEmail } from "@/lib/email";
import { getClientIp, hashIdentifier, hashIp } from "@/lib/ip";
import { logError } from "@/lib/log";
import { deletePrivateFiles, MediaError, storePrivatePhoto } from "@/lib/media";
import { requireMember } from "@/lib/member-auth";
import { verifyMemberCredentials } from "@/lib/member-auth/credentials";
import { createMemberSession, deleteMemberSessionByToken, deleteMemberSessions } from "@/lib/member-auth/session";
import { consumeMemberToken, issueMemberToken } from "@/lib/member-auth/tokens";
import { normalizeTrMobile } from "@/lib/phone";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { keyToDbDate } from "@/lib/time";
import {
  acceptInviteSchema, changeMemberPasswordSchema, emailField, formDataToObject, memberLoginSchema, memberProfileSchema,
  progressEntrySchema, resetPasswordSchema, toFieldErrors,
} from "@/lib/validation";
import { TAGS } from "@/server/cache-tags";
import type { ActionState } from "@/server/queries/types";

const WINDOW = 15 * 60 * 1000;
const LOGIN_GENERIC = "Telefon numarası veya şifre hatalı ya da hesap geçici olarak kilitli. Lütfen tekrar dene.";
const VALIDATION = "Lütfen işaretli alanları kontrol et.";
const FAILED = "İşlem tamamlanamadı. Lütfen tekrar dene.";
const TOO_MANY = "Çok fazla deneme yapıldı. Lütfen 15 dakika sonra tekrar dene.";
const RESET_GENERIC =
  "Kayıtlı bir e-posta adresin varsa sıfırlama bağlantısı gönderildi. E-postan yoksa salonla iletişime geç.";
const TOKEN_INVALID = "Bağlantının süresi dolmuş veya daha önce kullanılmış. Salondan yeni bir bağlantı isteyebilirsin.";

async function ipHash() {
  return hashIp(getClientIp(await headers()));
}

/** Oturum sabitleme önlemi: önceki çerez varsa oturumu silinir, her girişte yeni token üretilir. */
async function startMemberSession(memberId: string) {
  const jar = await cookies();
  const previous = jar.get(MEMBER_SESSION_COOKIE)?.value;
  if (previous) await deleteMemberSessionByToken(previous);
  const { token } = await createMemberSession(memberId, (await headers()).get("user-agent"));
  jar.set(MEMBER_SESSION_COOKIE, token, cookieOptions(MEMBER_SESSION_TTL_MS / 1000));
}

/** Alanlar: phone, password, next? (yalnızca /uye ile başlayan yol). Başarıda /uye'ye (veya next) redirect. */
export async function memberLogin(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const parsed = memberLoginSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return { ok: false, message: LOGIN_GENERIC };
  const phone = normalizeTrMobile(parsed.data.phone);
  const ip = await ipHash();
  const idKey = `mlogin:id:${hashIdentifier("phone", phone ?? parsed.data.phone)}`;
  const [ipLimit, idLimit] = await Promise.all([rateLimit(`mlogin:ip:${ip}`, 20, WINDOW), rateLimit(idKey, 10, WINDOW)]);
  if (!ipLimit.ok || !idLimit.ok) return { ok: false, message: TOO_MANY };

  const result = await verifyMemberCredentials(phone, parsed.data.password);
  if (!result.ok) return { ok: false, message: LOGIN_GENERIC };
  await resetRateLimit(idKey);
  await startMemberSession(result.memberId);
  redirect(safeNextPath(parsed.data.next, "/uye"));
}

export async function memberLogout(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(MEMBER_SESSION_COOKIE)?.value;
  if (token) await deleteMemberSessionByToken(token);
  jar.delete(deleteCookieOptions(MEMBER_SESSION_COOKIE));
  redirect("/uye/giris");
}

/** Davet linki: token, password, passwordConfirm, kvkkConsent. Başarıda oturum açar → /uye */
export async function acceptInvite(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const parsed = acceptInviteSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return { ok: false, message: VALIDATION, fieldErrors: toFieldErrors(parsed.error) };
  if (!(await rateLimit(`invite:ip:${await ipHash()}`, 20, WINDOW)).ok) return { ok: false, message: TOO_MANY };
  const passwordHash = await hashPassword(parsed.data.password);
  let memberId: string | null = null;
  try {
    memberId = await db.$transaction(async (tx) => {
      const id = await consumeMemberToken(parsed.data.token, "INVITE", tx);
      if (!id) return null;
      const m = await tx.member.findUnique({ where: { id }, select: { status: true } });
      if (!m || m.status === "DISABLED") return null;
      await tx.member.update({
        where: { id },
        data: {
          passwordHash, failedLoginCount: 0, lockedUntil: null, kvkkConsentAt: new Date(),
          status: m.status === "INVITED" ? "ACTIVE" : m.status,
        },
      });
      await tx.memberSession.deleteMany({ where: { memberId: id } });
      return id;
    });
  } catch (err) {
    logError("davet-kabul", err);
    return { ok: false, message: FAILED };
  }
  if (!memberId) return { ok: false, message: TOKEN_INVALID };
  updateTag(TAGS.referrers);
  await startMemberSession(memberId);
  redirect("/uye");
}

/** Alan: identifier (telefon veya e-posta). Her durumda AYNI genel mesaj (numaralandırma yok). */
export async function requestPasswordReset(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const raw = formData.get("identifier");
  const identifier = typeof raw === "string" ? raw.trim().slice(0, 254) : "";
  if (!identifier) return { ok: false, message: "Telefon numaranı veya e-posta adresini gir.", fieldErrors: { identifier: ["Bu alan zorunludur."] } };
  const ip = await ipHash();
  const [ipLimit, idLimit] = await Promise.all([
    rateLimit(`mreset:ip:${ip}`, 5, WINDOW),
    rateLimit(`mreset:id:${hashIdentifier("id", identifier)}`, 3, 60 * 60 * 1000),
  ]);
  if (!ipLimit.ok || !idLimit.ok) return { ok: false, message: TOO_MANY };
  // Arama, token üretimi ve e-posta YANITTAN SONRA (after) çalışır: yanıt süresi kimliğin
  // kayıtlı olup olmadığını ele vermez (zamanlama ile numaralandırma önlemi — A-03).
  after(async () => {
    try {
      const phone = normalizeTrMobile(identifier);
      const email = phone ? null : emailField.safeParse(identifier).data ?? null;
      const m = phone
        ? await db.member.findUnique({ where: { phone }, select: { id: true, firstName: true, email: true, status: true } })
        : email
          ? await db.member.findUnique({ where: { email }, select: { id: true, firstName: true, email: true, status: true } })
          : null;
      // Yalnızca şifresi olan (davet kabul edilmiş) ve e-postası kayıtlı üyeye gönderilir.
      if (m && m.email && m.status !== "DISABLED" && m.status !== "INVITED") {
        const { url } = await issueMemberToken(m.id, "PASSWORD_RESET");
        await sendEmail({ to: m.email, ...passwordResetEmail(m.firstName, url) });
      }
    } catch (err) {
      logError("sifre-sifirlama-istek", err);
    }
  });
  return { ok: true, message: RESET_GENERIC };
}

/** token, password, passwordConfirm → tüm oturumları kapatır, yeni oturum açar → /uye */
export async function resetPassword(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const parsed = resetPasswordSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return { ok: false, message: VALIDATION, fieldErrors: toFieldErrors(parsed.error) };
  if (!(await rateLimit(`mresetdo:ip:${await ipHash()}`, 20, WINDOW)).ok) return { ok: false, message: TOO_MANY };
  const passwordHash = await hashPassword(parsed.data.password);
  let memberId: string | null = null;
  try {
    memberId = await db.$transaction(async (tx) => {
      const id = await consumeMemberToken(parsed.data.token, "PASSWORD_RESET", tx);
      if (!id) return null;
      const m = await tx.member.findUnique({ where: { id }, select: { status: true } });
      if (!m || m.status === "DISABLED") return null;
      await tx.member.update({ where: { id }, data: { passwordHash, failedLoginCount: 0, lockedUntil: null } });
      await tx.memberSession.deleteMany({ where: { memberId: id } });
      return id;
    });
  } catch (err) {
    logError("sifre-sifirlama", err);
    return { ok: false, message: FAILED };
  }
  if (!memberId) return { ok: false, message: TOKEN_INVALID };
  await startMemberSession(memberId);
  redirect("/uye");
}

/** recordedOn (YYYY-MM-DD, gelecek olamaz), weightKg?, bodyFatPct?, muscleKg?, chestCm?, waistCm?, hipCm?, armCm?, thighCm?, note?, photo? (File, jpg/png/webp/heic ≤ 8MB). En az bir ölçüm zorunlu. */
export async function addProgressEntry(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const me = await requireMember();
  const parsed = progressEntrySchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return { ok: false, message: VALIDATION, fieldErrors: toFieldErrors(parsed.error) };
  if (!(await rateLimit(`progress:${me.id}`, 10, 60 * 60 * 1000)).ok) return { ok: false, message: TOO_MANY };
  const { recordedOn, note, ...measures } = parsed.data;
  const photo = formData.get("photo");
  let stored: Awaited<ReturnType<typeof storePrivatePhoto>> | null = null;
  try {
    if (photo instanceof File && photo.size > 0) stored = await storePrivatePhoto(photo);
  } catch (err) {
    if (err instanceof MediaError) return { ok: false, message: err.userMessage, fieldErrors: { photo: [err.userMessage] } };
    logError("ilerleme-foto", err);
    return { ok: false, message: FAILED };
  }
  try {
    await db.$transaction(async (tx) => {
      const media = stored
        ? await tx.privateMedia.create({ data: { ...stored, ownerMemberId: me.id }, select: { id: true } })
        : null;
      await tx.progressEntry.create({
        data: { memberId: me.id, recordedOn: keyToDbDate(recordedOn), note: note ?? null, photoId: media?.id ?? null, createdByAdmin: false, ...measures },
      });
    });
  } catch (err) {
    if (stored) await deletePrivateFiles([stored.storageKey]);
    logError("ilerleme-kayit", err);
    return { ok: false, message: FAILED };
  }
  return { ok: true, message: "Ölçümün kaydedildi." };
}

/** Yalnızca üyenin kendi girdiği (createdByAdmin=false) kayıtlar silinebilir */
export async function deleteProgressEntry(entryId: string): Promise<ActionState> {
  const me = await requireMember();
  if (typeof entryId !== "string" || !/^[a-z0-9]{1,40}$/i.test(entryId)) return { ok: false, message: "Kayıt bulunamadı." };
  const entry = await db.progressEntry.findFirst({
    where: { id: entryId, memberId: me.id, createdByAdmin: false },
    include: { photo: { select: { id: true, storageKey: true, ownerMemberId: true } } },
  });
  if (!entry) return { ok: false, message: "Kayıt bulunamadı veya silinemez." };
  await db.$transaction(async (tx) => {
    await tx.progressEntry.delete({ where: { id: entry.id } });
    if (entry.photo && entry.photo.ownerMemberId === me.id) {
      const stillUsed = await tx.progressEntry.count({ where: { photoId: entry.photo.id } });
      if (!stillUsed) await tx.privateMedia.delete({ where: { id: entry.photo.id } });
    }
  });
  if (entry.photo) {
    const exists = await db.privateMedia.findUnique({ where: { id: entry.photo.id }, select: { id: true } });
    if (!exists) await deletePrivateFiles([entry.photo.storageKey]);
  }
  return { ok: true, message: "Kayıt silindi." };
}

/** Transaction + kapasite kontrolü; aktif üyelik şart; ders başlamadan en az 30 dk önce */
export async function bookClass(sessionId: string): Promise<ActionState> {
  const me = await requireMember();
  if (typeof sessionId !== "string" || !/^[a-z0-9]{1,40}$/i.test(sessionId)) return { ok: false, message: "Ders bulunamadı." };
  if (!(await rateLimit(`book:${me.id}`, 30, 10 * 60 * 1000)).ok) return { ok: false, message: TOO_MANY };
  try {
    const r = await reserveSpot(me.id, sessionId);
    if (r.ok) updateTag(TAGS.schedule);
    return { ok: r.ok, message: r.message };
  } catch (err) {
    logError("rezervasyon", err);
    return { ok: false, message: FAILED };
  }
}

/** Ders başlangıcına ≥ 2 saat varsa */
export async function cancelBooking(bookingId: string): Promise<ActionState> {
  const me = await requireMember();
  if (typeof bookingId !== "string" || !/^[a-z0-9]{1,40}$/i.test(bookingId)) return { ok: false, message: "Rezervasyon bulunamadı." };
  const r = await cancelOwnBooking(me.id, bookingId);
  if (r.ok) updateTag(TAGS.schedule);
  return { ok: r.ok, message: r.message };
}

/** email?, goals? (≤ 500) */
export async function updateMemberProfile(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const me = await requireMember();
  const parsed = memberProfileSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return { ok: false, message: VALIDATION, fieldErrors: toFieldErrors(parsed.error) };
  // Oturumlu üyenin başka hesaplardaki e-postaları sınamasını yavaşlatır (A-08).
  if (!(await rateLimit(`mprofile:${me.id}`, 10, 60 * 60 * 1000)).ok) return { ok: false, message: TOO_MANY };
  try {
    await db.member.update({ where: { id: me.id }, data: { email: parsed.data.email, goals: parsed.data.goals } });
    return { ok: true, message: "Bilgilerin güncellendi." };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      // Genel mesaj: adresin başka bir hesapta kayıtlı olduğu açıkça söylenmez.
      return { ok: false, message: "Bu e-posta adresi kullanılamıyor. Farklı bir adres dene veya salonla iletişime geç.", fieldErrors: { email: ["Bu e-posta adresi kullanılamıyor."] } };
    }
    logError("uye-profil", err);
    return { ok: false, message: FAILED };
  }
}

/** currentPassword, password, passwordConfirm → diğer oturumları kapatır */
export async function changeMemberPassword(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  const me = await requireMember();
  const parsed = changeMemberPasswordSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return { ok: false, message: VALIDATION, fieldErrors: toFieldErrors(parsed.error) };
  if (!(await rateLimit(`mpwchange:${me.id}`, 5, WINDOW)).ok) return { ok: false, message: TOO_MANY };
  const m = await db.member.findUniqueOrThrow({ where: { id: me.id }, select: { passwordHash: true } });
  if (!(await verifyPassword(parsed.data.currentPassword, m.passwordHash))) {
    return { ok: false, message: "Mevcut şifre hatalı.", fieldErrors: { currentPassword: ["Mevcut şifre hatalı."] } };
  }
  await db.member.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(parsed.data.password) } });
  const ended = await deleteMemberSessions(me.id, me.sessionId);
  return { ok: true, message: ended > 0 ? `Şifren değiştirildi. Diğer ${ended} cihazdaki oturum kapatıldı.` : "Şifren değiştirildi." };
}
