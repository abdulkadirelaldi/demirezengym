// Site geneli sabitler. Gerçek bilgiler: Instagram @demirezengym (2026-11-25) — bkz. CLAUDE.md "Gerçek bilgiler".
// Veritabanındaki ayarlar (getSiteSettings) önceliklidir; burada yalnızca değişmeyen/varsayılan bilgiler durur.
// Sağlık iddiası içeren ifadeler ("garanti", "kesin sonuç", "en iyi") KULLANILMAZ.
import type { GoalTag, HeroStat, PlanPeriod, ServiceIcon } from "@/server/queries/types";

export const SITE = {
  name: "Demirezen Gym",
  shortName: "Demirezen",
  domain: "demirezengym.com",
  title: "Demirezen Gym | Atakum Spor Salonu, Fitness ve Pilates",
  description:
    "Samsun Atakum Körfez'de spor salonu: fitness, vücut geliştirme, reformer pilates, crossfit ve kişisel antrenör (PT). Ücretsiz deneme günü al.",
  locale: "tr_TR",
  city: "Samsun",
  district: "Atakum",
  instagram: "https://www.instagram.com/demirezengym/",
  instagramHandle: "@demirezengym",
} as const;

export function siteUrl(): string {
  const raw = process.env.APP_URL || "https://demirezengym.com";
  return raw.replace(/\/+$/, "");
}

/** Yapılandırılmış adres (JSON-LD / yerel SEO). */
export const ADDRESS = {
  full: "Körfez, Çilingiroğlu Cd. No:12/A, 55270 Atakum/Samsun",
  street: "Körfez Mah., Çilingiroğlu Cd. No:12/A",
  postalCode: "55270",
  locality: "Atakum",
  region: "Samsun",
  country: "TR",
  mapsSearchUrl: "https://www.google.com/maps/search/?api=1&query=Demirezen+Gym+%C3%87ilingiro%C4%9Flu+Cd.+No%3A12%2FA+Atakum+Samsun",
} as const;

export const KEYWORDS = [
  "Atakum spor salonu",
  "Samsun spor salonu",
  "Samsun fitness",
  "Samsun reformer pilates",
  "Atakum pilates",
  "Samsun PT",
  "Samsun kişisel antrenör",
  "Samsun crossfit",
  "Samsun vücut geliştirme",
  "müsabaka hazırlığı Samsun",
  "Demirezen Gym",
];

import { SALON_MODULE_ACTIVE } from "@/lib/features";

// Ders programı salon modülüne bağlı (lib/features.ts); kapalıyken menülerden çıkar.
const salonLink = (l: { href: string }) => SALON_MODULE_ACTIVE || l.href !== "/ders-programi";

export const NAV_LINKS = [
  { href: "/hakkimizda", label: "Hakkımızda" },
  { href: "/hizmetler", label: "Hizmetler" },
  { href: "/paketler", label: "Paketler" },
  { href: "/ders-programi", label: "Ders Programı" },
  { href: "/program-testi", label: "Program Testi" },
  { href: "/donusumler", label: "Dönüşümler" },
  { href: "/iletisim", label: "İletişim" },
].filter(salonLink);

/** Mobil menü ve footer için genişletilmiş liste */
export const ALL_LINKS = [
  { href: "/hakkimizda", label: "Hakkımızda" },
  { href: "/hizmetler", label: "Hizmetler" },
  { href: "/egitmenler", label: "Eğitmenler" },
  { href: "/paketler", label: "Paketler" },
  { href: "/ders-programi", label: "Ders Programı" },
  { href: "/program-testi", label: "Sana Uygun Program" },
  { href: "/hesaplayicilar", label: "Hesaplayıcılar" },
  { href: "/donusumler", label: "Dönüşümler" },
  // Galeri: kurumsal tasarımda kişi fotoğrafları kaldırıldı; salon fotoğrafları gelince geri eklenecek.
  { href: "/blog", label: "Blog" },
  { href: "/iletisim", label: "İletişim" },
].filter(salonLink);

export const LEGAL_LINKS = [
  { href: "/kvkk", label: "KVKK Aydınlatma Metni" },
  { href: "/gizlilik-politikasi", label: "Gizlilik Politikası" },
  { href: "/cerez-politikasi", label: "Çerez Politikası" },
] as const;

/** Instagram'da yer alan gerçek hizmet listesi — veri yokken yedek */
export const SERVICE_NAMES = [
  "Fitness",
  "Vücut Geliştirme",
  "Reformer Pilates",
  "Müsabaka Hazırlığı",
  "Fizyoterapi",
  "Sporcu Beslenmesi",
  "Crossfit",
  "Kişisel Antrenör",
] as const;

/** Hero istatistikleri panelden boş gelirse */
export const DEFAULT_HERO_STATS: HeroStat[] = [
  { value: "7", label: "Branş" },
  { value: "1:1", label: "Kişisel antrenman" },
];

export const HERO_DEFAULTS = {
  eyebrow: "Atakum · Samsun",
  /** Açılıştaki el yazısı satırlar; büyük başlık panelden ("Dev başlık") gelir */
  script: ["Demirezen'de", "her gün daha"],
  title: "Güçlü antrenman",
  tagline:
    "Fitness, reformer pilates, kişisel antrenman ve sporcu beslenmesi tek çatı altında. Hedefine göre planlanmış, düzenli takip edilen bir program.",
};

export const GOAL_LABELS: Record<GoalTag, string> = {
  fat_loss: "Yağ yakımı",
  muscle: "Kas gelişimi",
  strength: "Güç",
  mobility: "Mobilite",
  competition: "Müsabaka",
  rehab: "Rehabilitasyon",
  nutrition: "Beslenme",
  conditioning: "Kondisyon",
};

export const PERIOD_LABELS: Record<PlanPeriod, string> = {
  MONTHLY: "Aylık",
  QUARTERLY: "3 Aylık",
  SEMIANNUAL: "6 Aylık",
  ANNUAL: "Yıllık",
  SESSION_PACK: "Seans paketi",
};

export const SERVICE_ICON_FALLBACK: ServiceIcon = "dumbbell";

export const TIME_SLOT_LABELS = {
  MORNING: "Sabah (06:00–12:00)",
  AFTERNOON: "Öğleden sonra (12:00–17:00)",
  EVENING: "Akşam (17:00 sonrası)",
} as const;

/** Genel, iddia içermeyen SSS — panelden SSS girilmemişse gösterilir */
export const DEFAULT_FAQS = [
  {
    id: "d1",
    question: "Ücretsiz deneme günü nasıl işliyor?",
    answer:
      "Formu doldurman yeterli. Ekibimiz seni arayıp uygun gün ve saati birlikte belirler. Deneme gününde salonu gezer, ekipmanları dener ve hedefini eğitmenle konuşursun.",
  },
  {
    id: "d2",
    question: "Daha önce hiç spor yapmadım, başlayabilir miyim?",
    answer:
      "Evet. Programlar seviyene göre planlanır. Başlangıçta hareket tekniğine ve sana uygun yüklemeye odaklanılır.",
  },
  {
    id: "d3",
    question: "Kişisel antrenör (PT) hizmeti var mı?",
    answer: "Evet, birebir PT çalışması yapılabilir. Detaylar ve uygun saatler için bizi arayabilir ya da WhatsApp'tan yazabilirsin.",
  },
  {
    id: "d4",
    question: "Üyelik ücretleri ne kadar?",
    answer: "Güncel paket fiyatları için Paketler sayfasına göz atabilir ya da salonu arayabilirsin. Ödemeler salonda yapılır.",
  },
  {
    id: "d5",
    question: "Yanımda ne getirmeliyim?",
    answer: "Rahat spor kıyafeti, temiz spor ayakkabısı, havlu ve su şişesi yeterli.",
  },
];
