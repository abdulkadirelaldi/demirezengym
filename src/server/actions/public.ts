"use server";
// SÖZLEŞME — imzalar sabittir. Gövdeler STUB: Backend ajanı uygular (zod + honeypot + hız sınırı + KVKK rıza).
import type { ActionState, QuizAnswers, QuizResult } from "@/server/queries/types";

/**
 * Tüm aday formlarının ortak ucu (deneme günü, test sonucu, paket talebi, davet).
 * Alanlar: fullName, phone (TR cep, normalize), email?, source ("TRIAL"|"QUIZ"|"PLAN"|"REFERRAL"),
 *   preferredDate? (YYYY-MM-DD, bugün..+30 gün), preferredTimeSlot? ("MORNING"|"AFTERNOON"|"EVENING"),
 *   interestedPlanId?, referralCode?, message? (≤1000),
 *   context? (JSON string: QUIZ → QuizAnswers; PLAN → { planId }), kvkkConsent ("on" zorunlu),
 *   marketingConsent ("on" isteğe bağlı), website (honeypot — boş olmalı)
 */
export async function requestTrial(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev; void formData; return { ok: true, message: "Talebin alındı! En kısa sürede seni arayacağız." };
}

/** Alanlar: fullName, phone, email?, message, kvkkConsent, website (honeypot) → Lead(source=CONTACT) */
export async function sendContactMessage(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev; void formData; return { ok: true, message: "Mesajın bize ulaştı." };
}

/** Saf hesaplama + DB'den eşleşen hizmet/eğitmen/paket. Kişisel veri almaz, aday oluşturmaz. IP başına hız sınırı. */
export async function getQuizResult(answers: QuizAnswers): Promise<{ ok: true; result: QuizResult } | { ok: false; message: string }> {
  void answers; return { ok: false, message: "Henüz hazır değil" };
}

/**
 * Hesaplayıcı sonucunu e-postayla gönder + Lead(source=CALCULATOR).
 * Alanlar: fullName, phone, email (zorunlu), calculator ("bmi"|"calorie"|"onerm"),
 *   inputs (JSON string — sunucu SONUCU YENİDEN HESAPLAR, istemci sonucuna güvenmez),
 *   kvkkConsent, marketingConsent?, website (honeypot)
 */
export async function sendCalculatorReport(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev; void formData; return { ok: true, message: "Sonuçların e-postana gönderildi." };
}
