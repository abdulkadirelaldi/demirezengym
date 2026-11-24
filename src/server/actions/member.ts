"use server";
// SÖZLEŞME — imzalar sabittir. Gövdeler STUB: Backend ajanı uygular.
// Giriş/şifre işlemleri hariç hepsi requireMember() ile korunur.
import type { ActionState } from "@/server/queries/types";

/** Alanlar: phone, password, next? (yalnızca /uye ile başlayan yol). Başarıda /uye'ye (veya next) redirect. */
export async function memberLogin(prev: ActionState, formData: FormData): Promise<ActionState> { void prev; void formData; return { ok: false, message: "STUB" }; }
export async function memberLogout(): Promise<void> {}
/** Davet linki: token, password, passwordConfirm, kvkkConsent. Başarıda oturum açar → /uye */
export async function acceptInvite(prev: ActionState, formData: FormData): Promise<ActionState> { void prev; void formData; return { ok: false, message: "STUB" }; }
/** Alan: identifier (telefon veya e-posta). Her durumda AYNI genel mesaj (numaralandırma yok). */
export async function requestPasswordReset(prev: ActionState, formData: FormData): Promise<ActionState> { void prev; void formData; return { ok: true, message: "Kayıtlı bir e-posta adresin varsa sıfırlama bağlantısı gönderildi. E-postan yoksa salonla iletişime geç." }; }
/** token, password, passwordConfirm → tüm oturumları kapatır, yeni oturum açar → /uye */
export async function resetPassword(prev: ActionState, formData: FormData): Promise<ActionState> { void prev; void formData; return { ok: false, message: "STUB" }; }
/** recordedOn (YYYY-MM-DD, gelecek olamaz), weightKg?, bodyFatPct?, muscleKg?, chestCm?, waistCm?, hipCm?, armCm?, thighCm?, note?, photo? (File, jpg/png/webp/heic ≤ 8MB). En az bir ölçüm zorunlu. */
export async function addProgressEntry(prev: ActionState, formData: FormData): Promise<ActionState> { void prev; void formData; return { ok: false, message: "STUB" }; }
/** Yalnızca üyenin kendi girdiği (createdByAdmin=false) kayıtlar silinebilir */
export async function deleteProgressEntry(entryId: string): Promise<ActionState> { void entryId; return { ok: false, message: "STUB" }; }
/** Transaction + kapasite kontrolü; aktif üyelik şart; ders başlamadan en az 30 dk önce */
export async function bookClass(sessionId: string): Promise<ActionState> { void sessionId; return { ok: false, message: "STUB" }; }
/** Ders başlangıcına ≥ 2 saat varsa */
export async function cancelBooking(bookingId: string): Promise<ActionState> { void bookingId; return { ok: false, message: "STUB" }; }
/** email?, goals? (≤ 500) */
export async function updateMemberProfile(prev: ActionState, formData: FormData): Promise<ActionState> { void prev; void formData; return { ok: false, message: "STUB" }; }
/** currentPassword, password, passwordConfirm → diğer oturumları kapatır */
export async function changeMemberPassword(prev: ActionState, formData: FormData): Promise<ActionState> { void prev; void formData; return { ok: false, message: "STUB" }; }
