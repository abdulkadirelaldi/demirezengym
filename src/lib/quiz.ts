// "Sana Uygun Program" testi — SAF modül (server-only DEĞİL). GoalTag skorlama ile eşleşen
// hizmet/eğitmen/paket seçimi ve haftalık plan üretimi. Kişisel/sağlık verisi işlemez.
import {
  GOAL_TAGS, type GoalTag, type PlanItem, type QuizAnswers, type QuizResult, type ServiceListItem,
  type TrainerListItem,
} from "@/server/queries/types";

export type TagWeights = Record<GoalTag, number>;

export const GOAL_TITLES: Record<GoalTag, string> = {
  fat_loss: "Yağ yakımı",
  muscle: "Kas gelişimi",
  strength: "Kuvvet",
  mobility: "Mobilite ve esneklik",
  competition: "Müsabaka hazırlığı",
  rehab: "Kontrollü güçlenme",
  nutrition: "Beslenme düzeni",
  conditioning: "Kondisyon",
};

const SECONDARY: Record<GoalTag, Partial<TagWeights>> = {
  fat_loss: { conditioning: 1.5, nutrition: 1 },
  muscle: { strength: 1.5, nutrition: 1 },
  strength: { muscle: 1.5, conditioning: 0.5 },
  mobility: { rehab: 1, conditioning: 0.5 },
  competition: { muscle: 1.5, nutrition: 1.5, strength: 1 },
  rehab: { mobility: 1.5, strength: 0.5 },
  nutrition: { fat_loss: 1.5, conditioning: 0.5 },
  conditioning: { fat_loss: 1.5, strength: 0.5 },
};

/** Cevaplardan etiket ağırlıkları: ana hedef 3 puan, ikincil hedefler ve kısıtlar ek puan. */
export function goalTagWeights(a: QuizAnswers): TagWeights {
  const w = Object.fromEntries(GOAL_TAGS.map((t) => [t, 0])) as TagWeights;
  const add = (t: GoalTag, n: number) => (w[t] += n);
  add(a.goal, 3);
  for (const [t, n] of Object.entries(SECONDARY[a.goal]) as [GoalTag, number][]) add(t, n);
  if (a.limitation === "injury") { add("rehab", 2); add("mobility", 1); }
  if (a.limitation === "postpartum") { add("mobility", 2); add("rehab", 1); add("conditioning", 0.5); }
  if (a.limitation === "senior") { add("mobility", 2); add("strength", 1); add("rehab", 1); }
  if (a.style === "group") add("conditioning", 1);
  if (a.level === "advanced" && (a.goal === "muscle" || a.goal === "strength")) add("competition", 0.5);
  return w;
}

export function scoreTags(tags: readonly string[], w: TagWeights): number {
  let s = 0;
  for (const t of new Set(tags)) if (t in w) s += w[t as GoalTag];
  return s;
}

/** Skora göre azalan (eşitlikte orijinal sıra korunur); skoru 0 olanlar yalnızca hiç eşleşme yoksa kullanılır. */
export function rankByTags<T>(
  items: readonly T[],
  getTags: (x: T) => readonly string[],
  w: TagWeights,
  limit: number,
  preferTag?: GoalTag,
): T[] {
  const pref = (x: { item: T }) => (preferTag && getTags(x.item).includes(preferTag) ? 1 : 0);
  const scored = items.map((item, i) => ({ item, i, s: scoreTags(getTags(item), w) }));
  // Eşitlikte tercih edilen etiket (ör. sakatlıkta "rehab") önce gelir.
  const positive = scored.filter((x) => x.s > 0).sort((a, b) => b.s - a.s || pref(b) - pref(a) || a.i - b.i);
  const pool = positive.length ? positive : scored;
  return pool.slice(0, limit).map((x) => x.item);
}

const DAY_NAMES = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
/** Haftalık gün dağılımı: arada dinlenme günü bırakacak şekilde (0 = Pazartesi). */
const DAY_LAYOUT: Record<QuizAnswers["daysPerWeek"], number[]> = {
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 3, 4],
  6: [0, 1, 2, 3, 4, 5],
};

/** Hedefe göre antrenman odakları (döngüsel kullanılır). */
const FOCUS: Record<GoalTag, string[]> = {
  fat_loss: [
    "Tüm vücut kuvvet antrenmanı + 15 dk interval kardiyo",
    "Orta tempo kardiyo (30–40 dk) + core",
    "Fonksiyonel devre antrenmanı",
    "Alt vücut kuvvet + yürüyüş bandı",
    "Üst vücut kuvvet + kürek/bisiklet",
    "Hafif tempo kardiyo + mobilite",
  ],
  muscle: [
    "İtiş günü: göğüs, omuz, arka kol",
    "Çekiş günü: sırt, arka omuz, ön kol",
    "Bacak ve kalça",
    "Üst vücut hipertrofi",
    "Alt vücut hipertrofi + core",
    "Zayıf bölge çalışması + mobilite",
  ],
  strength: [
    "Squat odaklı kuvvet + yardımcı hareketler",
    "Bench press odaklı kuvvet",
    "Deadlift odaklı kuvvet",
    "Overhead press + sırt",
    "Teknik tekrarları + hafif hacim",
    "Mobilite ve aktif toparlanma",
  ],
  mobility: [
    "Reformer pilates: core ve postür",
    "Tüm vücut mobilite akışı",
    "Hafif kuvvet + esneme",
    "Reformer pilates: denge ve esneklik",
    "Kalça ve omuz mobilitesi",
    "Yürüyüş + nefes ve esneme",
  ],
  competition: [
    "İtiş günü (yüksek hacim)",
    "Çekiş günü (yüksek hacim)",
    "Bacak günü",
    "Omuz + kol",
    "Zayıf bölge + poz çalışması",
    "Kardiyo + poz pratiği",
  ],
  rehab: [
    "Kontrollü kuvvet: büyük kas grupları, hafif yük",
    "Reformer pilates / mobilite",
    "Denge ve stabilizasyon",
    "Kontrollü kuvvet: üst vücut",
    "Düşük etkili kardiyo + esneme",
    "Aktif toparlanma",
  ],
  nutrition: [
    "Tüm vücut kuvvet antrenmanı",
    "Orta tempo kardiyo + core",
    "Fonksiyonel antrenman",
    "Tüm vücut kuvvet (farklı hareketler)",
    "Kardiyo + mobilite",
    "Hafif aktivite / yürüyüş",
  ],
  conditioning: [
    "Fonksiyonel devre antrenmanı",
    "Interval koşu / kürek + core",
    "Crossfit tarzı WOD",
    "Kuvvet + kondisyon kombinasyonu",
    "Uzun süreli orta tempo kardiyo",
    "Mobilite + hafif kondisyon",
  ],
};

const LEVEL_NOTE: Record<QuizAnswers["level"], string> = {
  beginner: " (teknik odaklı, hafif yük)",
  intermediate: "",
  advanced: " (ilerleyici yüklenme)",
};

const TIME_TEXT: Record<QuizAnswers["preferredTime"], string> = {
  MORNING: "sabah",
  AFTERNOON: "öğleden sonra",
  EVENING: "akşam",
};

const STYLE_TEXT: Record<QuizAnswers["style"], string> = {
  solo: "kendi temponda, salonda hazır programla",
  pt: "kişisel antrenör eşliğinde",
  group: "grup dersleriyle motivasyonunu yüksek tutarak",
};

/** Başlık, özet ve haftalık planı üretir (DB'siz). */
export function buildQuizPlan(a: QuizAnswers): Pick<QuizResult, "headline" | "summary" | "weeklyPlan"> & { weights: TagWeights } {
  const weights = goalTagWeights(a);
  const secondary = (Object.entries(weights) as [GoalTag, number][])
    .filter(([t]) => t !== a.goal)
    .sort((x, y) => y[1] - x[1])[0]?.[0];
  const title = GOAL_TITLES[a.goal];
  const headline = secondary
    ? `${title} + ${GOAL_TITLES[secondary].toLocaleLowerCase("tr-TR")} programı`
    : `${title} programı`;

  const days = DAY_LAYOUT[a.daysPerWeek];
  const softer = a.limitation !== "none";
  let focuses = FOCUS[softer && (a.goal === "fat_loss" || a.goal === "conditioning") ? "rehab" : a.goal];
  if (softer && a.goal !== "rehab" && a.goal !== "mobility") {
    // Kısıt varken yüksek etkili seanslar düşük etkili alternatifle değiştirilir.
    focuses = focuses.map((f) => f.replace(/interval kardiyo|Interval koşu \/ kürek|Crossfit tarzı WOD/gi, "düşük etkili kardiyo"));
  }
  const weeklyPlan = days.map((d, i) => {
    let focus = focuses[i % focuses.length] + LEVEL_NOTE[a.level];
    if (a.style === "group" && i % 2 === 1) {
      focus = a.goal === "mobility" || softer ? "Grup dersi: Reformer Pilates" : "Grup dersi: Crossfit / Fonksiyonel";
    }
    return { day: DAY_NAMES[d], focus };
  });

  const parts = [
    `Haftada ${a.daysPerWeek} gün, ${TIME_TEXT[a.preferredTime]} saatlerinde ve ${STYLE_TEXT[a.style]} ilerleyen bir plan.`,
  ];
  if (a.goal === "fat_loss" || a.goal === "nutrition" || a.goal === "competition") {
    parts.push("Antrenmanı düzenli bir beslenme planıyla desteklemek ilerlemeyi kolaylaştırır.");
  }
  if (softer) {
    parts.push("Başlamadan önce durumunu eğitmenimizle paylaşmanı ve gerekiyorsa hekim onayı almanı öneririz.");
  }
  parts.push("Sonuçlar kişiden kişiye değişir.");
  return { headline, summary: parts.join(" "), weeklyPlan, weights };
}

/** Plan + eşleşen içerik. Hizmet/eğitmen/paket en fazla 2'şer; paketlerde öne çıkan önce. */
export function buildQuizResult(
  a: QuizAnswers,
  catalog: { services: ServiceListItem[]; trainers: TrainerListItem[]; plans: PlanItem[] },
): QuizResult {
  const { weights, ...plan } = buildQuizPlan(a);
  const injury = a.limitation === "injury";
  let services = rankByTags(catalog.services, (s) => s.tags, weights, 2, injury ? "rehab" : undefined);
  if (injury) {
    // Ağrı/sakatlık varsa hedeften bağımsız olarak rehab (fizyoterapi) hizmeti ilk ikide yer alır.
    const rehab = rankByTags(catalog.services.filter((s) => s.tags.includes("rehab")), (s) => s.tags, weights, 1, "rehab")[0];
    if (rehab && !services.includes(rehab)) services = [services[0], rehab].filter(Boolean);
  }
  const trainers = rankByTags(catalog.trainers, (t) => t.specialties, weights, 2);
  const plans = rankByTags(catalog.plans, (p) => p.tags, weights, 2).sort(
    (x, y) => Number(y.isFeatured) - Number(x.isFeatured),
  );
  return { ...plan, services, trainers, plans };
}
