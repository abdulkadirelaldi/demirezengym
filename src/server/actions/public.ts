"use server";
// SÖZLEŞME — imzalar sabittir. zod + honeypot + hız sınırı + KVKK rıza.
import { headers } from "next/headers";
import { after } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { compute } from "@/lib/calculators";
import { db } from "@/lib/db";
import { calculatorReportEmail, deliverEmail, newLeadNotification, sendEmail } from "@/lib/email";
import { getClientIp, hashIdentifier, hashIp } from "@/lib/ip";
import { logError } from "@/lib/log";
import { buildQuizResult } from "@/lib/quiz";
import { rateLimit } from "@/lib/rate-limit";
import { keyToDbDate } from "@/lib/time";
import {
  calculatorReportSchema, contactSchema, formDataToObject, quizAnswersSchema, toFieldErrors, trialRequestSchema,
} from "@/lib/validation";
import { splitFullName, staffNotifyAddresses } from "@/server/members";
import { getPublishedPlans, getPublishedServices, getPublishedTrainers } from "@/server/queries/public";
import type { ActionState, QuizAnswers, QuizResult } from "@/server/queries/types";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

const TRIAL_OK = "Talebin alındı! En kısa sürede seni arayacağız.";
const CONTACT_OK = "Mesajın bize ulaştı. En kısa sürede dönüş yapacağız.";
const REPORT_OK = "Sonuçların e-postana gönderildi.";
const GENERIC_ERROR = "Bir sorun oluştu. Lütfen biraz sonra tekrar dene veya bizi telefonla ara.";
const TOO_MANY = "Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar dene.";
const VALIDATION = "Lütfen işaretli alanları kontrol et.";

function honeypotFilled(formData: FormData): boolean {
  const v = formData.get("website");
  return typeof v === "string" && v.trim() !== "";
}

async function clientIpHash(): Promise<string> {
  return hashIp(getClientIp(await headers()));
}

/** IP başına 5 / 10 dk + aynı telefonla günde 5 (IP değiştirerek spam'e karşı). Sıralı: IP'ye takılan telefon sayacını tüketmez. */
async function withinPublicLimits(kind: string, ipHash: string, phone: string): Promise<boolean> {
  if (!(await rateLimit(`${kind}:ip:${ipHash}`, 5, 10 * MINUTE)).ok) return false;
  return (await rateLimit(`${kind}:phone:${hashIdentifier("phone", phone)}`, 5, DAY)).ok;
}

function notifyStaff(source: string) {
  after(async () => {
    try {
      const to = await staffNotifyAddresses();
      const mail = newLeadNotification(source, new Date());
      for (const address of to) await sendEmail({ to: address, ...mail });
    } catch (err) {
      logError("aday-bildirim", err);
    }
  });
}

/** JSON metnini güvenle ayrıştırır (geçersizse undefined). */
function parseJson(text: string | undefined): unknown {
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/**
 * Tüm aday formlarının ortak ucu (deneme günü, test sonucu, paket talebi, davet).
 * Alanlar: fullName, phone (TR cep, normalize), email?, source ("TRIAL"|"QUIZ"|"PLAN"|"REFERRAL"),
 *   preferredDate? (YYYY-MM-DD, bugün..+30 gün), preferredTimeSlot? ("MORNING"|"AFTERNOON"|"EVENING"),
 *   interestedPlanId?, referralCode?, message? (≤1000),
 *   context? (JSON string: QUIZ → QuizAnswers; PLAN → { planId }), kvkkConsent ("on" zorunlu),
 *   marketingConsent ("on" isteğe bağlı), website (honeypot — boş olmalı)
 */
export async function requestTrial(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  // Bot tuzağı: doluysa başarılıymış gibi davran, hiçbir şey kaydetme.
  if (honeypotFilled(formData)) return { ok: true, message: TRIAL_OK };
  const parsed = trialRequestSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return { ok: false, message: VALIDATION, fieldErrors: toFieldErrors(parsed.error) };
  const d = parsed.data;

  try {
    const ipHash = await clientIpHash();
    if (!(await withinPublicLimits("lead", ipHash, d.phone))) return { ok: false, message: TOO_MANY };

    // Bağlam: QUIZ → doğrulanmış test cevapları; PLAN → paket kimliği
    const ctx = parseJson(d.context);
    let payload: Prisma.InputJsonValue | undefined;
    let planId = d.interestedPlanId;
    if (d.source === "QUIZ") {
      const answers = quizAnswersSchema.safeParse(ctx);
      if (answers.success) payload = { quizAnswers: answers.data };
    } else if (d.source === "PLAN" && ctx && typeof ctx === "object" && "planId" in ctx && typeof ctx.planId === "string") {
      planId ??= ctx.planId.slice(0, 40);
    }
    const plan = planId && /^[a-z0-9]{1,40}$/i.test(planId)
      ? await db.plan.findFirst({ where: { id: planId, isPublished: true }, select: { id: true, name: true } })
      : null;
    if (plan) payload = { ...((payload as object) ?? {}), plan: { id: plan.id, name: plan.name } };

    // Davet kodu: geçerli + davet sistemi açık + kendini davet etmiyor → ödül PENDING
    const settings = await db.siteSettings.findUnique({
      where: { id: "singleton" },
      select: { referralEnabled: true, referralRewardText: true },
    });
    const referrer = d.referralCode && (settings?.referralEnabled ?? true)
      ? await db.member.findUnique({ where: { referralCode: d.referralCode }, select: { id: true, phone: true, status: true } })
      : null;
    const validReferrer = referrer && referrer.status !== "DISABLED" && referrer.status !== "INVITED" && referrer.phone !== d.phone
      ? referrer
      : null;
    const source = validReferrer && d.source === "TRIAL" ? "REFERRAL" : d.source;

    await db.$transaction(async (tx) => {
      const lead = await tx.lead.create({
        data: {
          fullName: d.fullName,
          phone: d.phone,
          email: d.email ?? null,
          source,
          message: d.message ?? null,
          payload,
          preferredDate: d.preferredDate ? keyToDbDate(d.preferredDate) : null,
          preferredTimeSlot: d.preferredTimeSlot ?? null,
          interestedPlanId: plan?.id ?? null,
          referrerId: validReferrer?.id ?? null,
          referralCode: d.referralCode ?? null,
          kvkkConsentAt: new Date(),
          marketingConsent: d.marketingConsent,
          ipHash,
        },
        select: { id: true },
      });
      if (validReferrer) {
        await tx.referralReward.create({
          data: { referrerId: validReferrer.id, leadId: lead.id, status: "PENDING", rewardText: settings?.referralRewardText ?? null },
        });
      }
    });

    notifyStaff(source);
    return { ok: true, message: TRIAL_OK };
  } catch (err) {
    logError("deneme-talebi", err);
    return { ok: false, message: GENERIC_ERROR };
  }
}

/** Alanlar: fullName, phone, email?, message, kvkkConsent, website (honeypot) → Lead(source=CONTACT) */
export async function sendContactMessage(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  if (honeypotFilled(formData)) return { ok: true, message: CONTACT_OK };
  const parsed = contactSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return { ok: false, message: VALIDATION, fieldErrors: toFieldErrors(parsed.error) };
  const d = parsed.data;
  try {
    const ipHash = await clientIpHash();
    if (!(await withinPublicLimits("contact", ipHash, d.phone))) return { ok: false, message: TOO_MANY };
    await db.lead.create({
      data: {
        fullName: d.fullName, phone: d.phone, email: d.email ?? null, source: "CONTACT", message: d.message,
        kvkkConsentAt: new Date(), marketingConsent: d.marketingConsent, ipHash,
      },
    });
    notifyStaff("CONTACT");
    return { ok: true, message: CONTACT_OK };
  } catch (err) {
    logError("iletisim", err);
    return { ok: false, message: GENERIC_ERROR };
  }
}

/** Saf hesaplama + DB'den eşleşen hizmet/eğitmen/paket. Kişisel veri almaz, aday oluşturmaz. IP başına hız sınırı. */
export async function getQuizResult(answers: QuizAnswers): Promise<{ ok: true; result: QuizResult } | { ok: false; message: string }> {
  const parsed = quizAnswersSchema.safeParse(answers);
  if (!parsed.success) return { ok: false, message: "Lütfen tüm soruları cevapla." };
  try {
    const ipHash = await clientIpHash();
    if (!(await rateLimit(`quiz:ip:${ipHash}`, 30, 10 * MINUTE)).ok) return { ok: false, message: TOO_MANY };
    const [services, trainers, plans] = await Promise.all([getPublishedServices(), getPublishedTrainers(), getPublishedPlans()]);
    return { ok: true, result: buildQuizResult(parsed.data, { services, trainers, plans }) };
  } catch (err) {
    logError("program-testi", err);
    return { ok: false, message: GENERIC_ERROR };
  }
}

/**
 * Hesaplayıcı sonucunu e-postayla gönder + Lead(source=CALCULATOR).
 * Alanlar: fullName, phone, email (zorunlu), calculator ("bmi"|"calorie"|"onerm"),
 *   inputs (JSON string — sunucu SONUCU YENİDEN HESAPLAR, istemci sonucuna güvenmez),
 *   kvkkConsent, marketingConsent?, website (honeypot)
 */
export async function sendCalculatorReport(prev: ActionState, formData: FormData): Promise<ActionState> {
  void prev;
  if (honeypotFilled(formData)) return { ok: true, message: REPORT_OK };
  const parsed = calculatorReportSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) return { ok: false, message: VALIDATION, fieldErrors: toFieldErrors(parsed.error) };
  const d = parsed.data;
  const computation = compute(d.calculator, parseJson(d.inputs));
  if (!computation) {
    return { ok: false, message: "Hesaplama değerleri geçersiz. Lütfen değerleri kontrol edip yeniden hesapla." };
  }
  try {
    const ipHash = await clientIpHash();
    if (!(await withinPublicLimits("calc", ipHash, d.phone))) return { ok: false, message: TOO_MANY };
    if (!(await rateLimit(`calc:email:${hashIdentifier("email", d.email)}`, 5, DAY)).ok) return { ok: false, message: TOO_MANY };

    await db.lead.create({
      data: {
        fullName: d.fullName, phone: d.phone, email: d.email, source: "CALCULATOR",
        payload: JSON.parse(JSON.stringify(computation)) as Prisma.InputJsonValue,
        kvkkConsentAt: new Date(), marketingConsent: d.marketingConsent, ipHash,
      },
    });
    notifyStaff("CALCULATOR");

    const sent = await deliverEmail({ to: d.email, ...calculatorReportEmail(splitFullName(d.fullName).firstName, computation) });
    if (!sent.ok && process.env.NODE_ENV === "production") {
      return { ok: true, message: "Talebin alındı ancak e-posta şu an gönderilemedi. Ekibimiz seninle iletişime geçecek." };
    }
    return { ok: true, message: REPORT_OK };
  } catch (err) {
    logError("hesaplayici-rapor", err);
    return { ok: false, message: GENERIC_ERROR };
  }
}
