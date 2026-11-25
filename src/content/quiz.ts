// "Sana Uygun Program" testi soru metinleri. Değerler QuizAnswers sözleşmesiyle birebir eşleşir.
// KVKK: kısıt sorusunda ayrıntı istenmez; yalnızca genel seçenek.
import type { QuizAnswers } from "@/server/queries/types";

export type QuizStep<K extends keyof QuizAnswers = keyof QuizAnswers> = {
  key: K;
  title: string;
  hint?: string;
  options: { value: QuizAnswers[K]; label: string; description?: string }[];
};

export const QUIZ_STEPS: QuizStep[] = [
  {
    key: "goal",
    title: "Ana hedefin ne?",
    hint: "En çok önem verdiğini seç.",
    options: [
      { value: "fat_loss", label: "Yağ yakmak", description: "Daha fit ve hafif hissetmek" },
      { value: "muscle", label: "Kas kazanmak", description: "Daha dolgun ve güçlü bir görünüm" },
      { value: "strength", label: "Güçlenmek", description: "Daha ağır kaldırmak" },
      { value: "conditioning", label: "Kondisyon", description: "Nefes, dayanıklılık, enerji" },
      { value: "mobility", label: "Esneklik ve duruş", description: "Daha rahat hareket etmek" },
      { value: "competition", label: "Müsabakaya hazırlanmak", description: "Sahneye ya da yarışmaya hazırlık" },
      { value: "rehab", label: "Kontrollü güçlenme", description: "Ağrısız, güvenli bir başlangıç" },
      { value: "nutrition", label: "Beslenme düzeni", description: "Ne yiyeceğimi bilmek" },
    ],
  },
  {
    key: "level",
    title: "Şu anki seviyen?",
    options: [
      { value: "beginner", label: "Yeni başlıyorum", description: "Düzenli antrenman yapmadım ya da uzun ara verdim" },
      { value: "intermediate", label: "Orta seviye", description: "Birkaç aydır düzenli çalışıyorum" },
      { value: "advanced", label: "İleri seviye", description: "Yıllardır antrenman yapıyorum" },
    ],
  },
  {
    key: "daysPerWeek",
    title: "Haftada kaç gün ayırabilirsin?",
    options: [
      { value: 2, label: "2 gün" },
      { value: 3, label: "3 gün" },
      { value: 4, label: "4 gün" },
      { value: 5, label: "5 gün" },
      { value: 6, label: "6 gün" },
    ],
  },
  {
    key: "preferredTime",
    title: "Hangi saatler sana uygun?",
    options: [
      { value: "MORNING", label: "Sabah", description: "İşe / okula gitmeden" },
      { value: "AFTERNOON", label: "Öğleden sonra", description: "Gün ortası" },
      { value: "EVENING", label: "Akşam", description: "Gün bittikten sonra" },
    ],
  },
  {
    key: "style",
    title: "Nasıl çalışmayı seversin?",
    options: [
      { value: "solo", label: "Kendi başıma", description: "Programımı alır, kendim uygularım" },
      { value: "pt", label: "Kişisel antrenörle", description: "Birebir takip ve düzeltme" },
      { value: "group", label: "Grup derslerinde", description: "Enerjisi yüksek ortak dersler" },
    ],
  },
  {
    key: "limitation",
    title: "Dikkat etmemiz gereken bir durum var mı?",
    hint: "Ayrıntı yazmana gerek yok — yalnızca programı güvenli kurmamız için.",
    options: [
      { value: "none", label: "Hayır, yok" },
      { value: "injury", label: "Ağrı ya da eski bir sakatlık" },
      { value: "postpartum", label: "Doğum sonrası dönem" },
      { value: "senior", label: "50 yaş üstüyüm" },
    ],
  },
];
