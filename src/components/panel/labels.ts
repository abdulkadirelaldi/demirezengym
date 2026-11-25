import type { GoalTag } from "@/server/queries/types";
import type { Tone } from "./ui";

export const GOAL_TAG_LABELS: Record<GoalTag, string> = {
  fat_loss: "Yağ yakımı",
  muscle: "Kas gelişimi",
  strength: "Kuvvet",
  mobility: "Mobilite",
  competition: "Müsabaka",
  rehab: "Rehabilitasyon",
  nutrition: "Beslenme",
  conditioning: "Kondisyon",
};
export const GOAL_TAG_OPTIONS = (Object.keys(GOAL_TAG_LABELS) as GoalTag[]).map((v) => ({ value: v, label: GOAL_TAG_LABELS[v] }));

export const LEAD_STATUS: Record<string, { label: string; tone: Tone }> = {
  NEW: { label: "Yeni", tone: "red" },
  CONTACTED: { label: "Arandı", tone: "neutral" },
  TRIAL_BOOKED: { label: "Deneme planlandı", tone: "white" },
  TRIAL_DONE: { label: "Deneme yapıldı", tone: "neutral" },
  CONVERTED: { label: "Üye oldu", tone: "white" },
  LOST: { label: "Kaybedildi", tone: "muted" },
};

export const LEAD_SOURCE: Record<string, string> = {
  TRIAL: "Deneme formu",
  QUIZ: "Program testi",
  CALCULATOR: "Hesaplayıcı",
  REFERRAL: "Davet",
  CONTACT: "İletişim",
  PLAN: "Paket talebi",
};

export const TIME_SLOT: Record<string, string> = { MORNING: "Sabah", AFTERNOON: "Öğleden sonra", EVENING: "Akşam" };

export const MEMBER_STATUS: Record<string, { label: string; tone: Tone }> = {
  INVITED: { label: "Davet edildi", tone: "neutral" },
  ACTIVE: { label: "Aktif", tone: "white" },
  FROZEN: { label: "Dondurulmuş", tone: "neutral" },
  EXPIRED: { label: "Süresi doldu", tone: "muted" },
  DISABLED: { label: "Kapalı", tone: "redSoft" },
};

export const MEMBERSHIP_STATUS: Record<string, { label: string; tone: Tone }> = {
  ACTIVE: { label: "Aktif", tone: "white" },
  FROZEN: { label: "Dondurulmuş", tone: "neutral" },
  EXPIRED: { label: "Bitti", tone: "muted" },
};

export const BOOKING_STATUS: Record<string, { label: string; tone: Tone }> = {
  BOOKED: { label: "Rezerve", tone: "white" },
  CANCELLED: { label: "İptal", tone: "muted" },
  ATTENDED: { label: "Geldi", tone: "neutral" },
  NO_SHOW: { label: "Gelmedi", tone: "redSoft" },
};

export const REWARD_STATUS: Record<string, { label: string; tone: Tone }> = {
  PENDING: { label: "Bekliyor", tone: "neutral" },
  EARNED: { label: "Hak edildi", tone: "red" },
  GIVEN: { label: "Verildi", tone: "white" },
  VOID: { label: "Geçersiz", tone: "muted" },
};

export const PLAN_PERIOD: Record<string, string> = {
  MONTHLY: "Aylık",
  QUARTERLY: "3 aylık",
  SEMIANNUAL: "6 aylık",
  ANNUAL: "Yıllık",
  SESSION_PACK: "Ders paketi",
};

export const GENDER: Record<string, string> = { FEMALE: "Kadın", MALE: "Erkek", OTHER: "Diğer" };

export const SERVICE_ICON_LABELS: Record<string, string> = {
  dumbbell: "Dambıl", trophy: "Kupa", pilates: "Pilates", heart: "Kalp", apple: "Elma (beslenme)", flame: "Alev", activity: "Aktivite",
};

export const CLASS_COLOR_LABELS: Record<string, string> = { red: "Kırmızı", white: "Beyaz", ink: "Koyu" };
