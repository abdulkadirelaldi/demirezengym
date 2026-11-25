// Hesaplayıcılar — SAF modül (server-only DEĞİL). İstemci anında hesaplar; sunucu
// "Sonucu e-postama gönder" isteğinde aynı fonksiyonlarla YENİDEN hesaplar (istemciye güvenmez).
// Sonuçlar bilgilendirme amaçlıdır; tıbbi tavsiye değildir.

export type CalculatorKind = "bmi" | "calorie" | "onerm";

export const RANGES = {
  weightKg: { min: 30, max: 300 },
  heightCm: { min: 120, max: 230 },
  age: { min: 15, max: 90 },
  liftKg: { min: 1, max: 500 },
  reps: { min: 1, max: 12 },
} as const;

const round1 = (n: number) => Math.round(n * 10) / 10;
const inRange = (n: unknown, r: { min: number; max: number }): n is number =>
  typeof n === "number" && Number.isFinite(n) && n >= r.min && n <= r.max;

// ───────────── VKİ (BMI) ─────────────

export type BmiCategory = "underweight" | "normal" | "overweight" | "obese";
export const BMI_LABELS: Record<BmiCategory, string> = {
  underweight: "Normalin altında",
  normal: "Normal",
  overweight: "Fazla kilolu",
  obese: "Obez",
};
export type BmiInput = { weightKg: number; heightCm: number };
export type BmiResult = {
  bmi: number;
  category: BmiCategory;
  label: string;
  /** Bu boy için VKİ 18,5–24,9 aralığına karşılık gelen kilo aralığı */
  healthyWeightKg: { min: number; max: number };
};

export function calculateBmi({ weightKg, heightCm }: BmiInput): BmiResult {
  const m = heightCm / 100;
  const bmi = round1(weightKg / (m * m));
  const category: BmiCategory = bmi < 18.5 ? "underweight" : bmi < 25 ? "normal" : bmi < 30 ? "overweight" : "obese";
  return {
    bmi,
    category,
    label: BMI_LABELS[category],
    healthyWeightKg: { min: round1(18.5 * m * m), max: round1(24.9 * m * m) },
  };
}

// ───────────── Günlük kalori + makro (Mifflin-St Jeor) ─────────────

export type Sex = "male" | "female";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "active" | "very_active";
export type CalorieGoal = "lose" | "maintain" | "gain";

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2, // masa başı, egzersiz yok
  light: 1.375, // haftada 1–3 gün hafif egzersiz
  moderate: 1.55, // haftada 3–5 gün orta egzersiz
  active: 1.725, // haftada 6–7 gün yoğun egzersiz
  very_active: 1.9, // günde iki antrenman / fiziksel iş
};
export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: "Hareketsiz (masa başı)",
  light: "Hafif aktif (haftada 1–3 gün)",
  moderate: "Orta aktif (haftada 3–5 gün)",
  active: "Çok aktif (haftada 6–7 gün)",
  very_active: "Aşırı aktif (günde 2 antrenman / fiziksel iş)",
};
export const GOAL_LABELS: Record<CalorieGoal, string> = {
  lose: "Kilo vermek",
  maintain: "Kilomu korumak",
  gain: "Kilo / kas almak",
};
/** Hedefe göre kalori düzeltmesi ve kilo başına protein (g/kg) */
const GOAL_RULES: Record<CalorieGoal, { calorieFactor: number; proteinPerKg: number }> = {
  lose: { calorieFactor: 0.8, proteinPerKg: 2.0 },
  maintain: { calorieFactor: 1, proteinPerKg: 1.6 },
  gain: { calorieFactor: 1.1, proteinPerKg: 1.8 },
};
const FAT_SHARE = 0.25; // kalorinin %25'i yağdan

export type CalorieInput = {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevel;
  goal: CalorieGoal;
};
export type CalorieResult = {
  bmr: number; // bazal metabolizma (kcal)
  tdee: number; // günlük toplam harcama (kcal)
  target: number; // hedefe göre önerilen günlük kalori
  macros: { proteinG: number; fatG: number; carbsG: number };
};

/** Mifflin-St Jeor: 10·kg + 6,25·cm − 5·yaş + 5 (erkek) / −161 (kadın) */
export function mifflinStJeor(sex: Sex, age: number, heightCm: number, weightKg: number): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === "male" ? 5 : -161);
}

export function calculateCalories(input: CalorieInput): CalorieResult {
  const bmr = mifflinStJeor(input.sex, input.age, input.heightCm, input.weightKg);
  const tdee = bmr * ACTIVITY_FACTORS[input.activity];
  const rule = GOAL_RULES[input.goal];
  // Kilo verirken bazal metabolizmanın altına inilmez (güvenli taban).
  let target = tdee * rule.calorieFactor;
  if (input.goal === "lose") target = Math.max(target, bmr);
  target = Math.round(target / 10) * 10;
  const proteinG = Math.round(input.weightKg * rule.proteinPerKg);
  const fatG = Math.round((target * FAT_SHARE) / 9);
  const carbsG = Math.max(0, Math.round((target - proteinG * 4 - fatG * 9) / 4));
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), target, macros: { proteinG, fatG, carbsG } };
}

// ───────────── 1RM (Epley + Brzycki ortalaması) ─────────────

export type OneRmInput = { weightKg: number; reps: number };
export type OneRmResult = {
  oneRm: number;
  epley: number;
  brzycki: number;
  /** %95 … %50, her biri için kilo (0,5 kg'a yuvarlı) ve yaklaşık tekrar */
  table: { percent: number; weightKg: number; reps: number }[];
};

const roundHalf = (n: number) => Math.round(n * 2) / 2;
export const ONE_RM_PERCENTS = [95, 90, 85, 80, 75, 70, 65, 60, 55, 50] as const;

export function epley(weightKg: number, reps: number): number {
  return reps === 1 ? weightKg : weightKg * (1 + reps / 30);
}
export function brzycki(weightKg: number, reps: number): number {
  return reps === 1 ? weightKg : (weightKg * 36) / (37 - reps);
}

export function calculateOneRm({ weightKg, reps }: OneRmInput): OneRmResult {
  const e = epley(weightKg, reps);
  const b = brzycki(weightKg, reps);
  const oneRm = (e + b) / 2;
  return {
    oneRm: roundHalf(oneRm),
    epley: roundHalf(e),
    brzycki: roundHalf(b),
    table: ONE_RM_PERCENTS.map((percent) => ({
      percent,
      weightKg: roundHalf((oneRm * percent) / 100),
      // Epley'in tersi: tekrar ≈ 30·(1/p − 1)
      reps: Math.max(1, Math.round(30 * (100 / percent - 1))),
    })),
  };
}

// ───────────── Doğrulama + tek giriş noktası (sunucu yeniden hesaplaması) ─────────────

const num = (v: unknown): number | undefined => {
  if (typeof v === "number") return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v.replace(",", "."));
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
};

const oneOf = <T extends string>(v: unknown, list: readonly T[]): T | undefined =>
  typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T) : undefined;

export function parseBmiInput(raw: unknown): BmiInput | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const weightKg = num(r.weightKg);
  const heightCm = num(r.heightCm);
  if (!inRange(weightKg, RANGES.weightKg) || !inRange(heightCm, RANGES.heightCm)) return null;
  return { weightKg, heightCm };
}

export function parseCalorieInput(raw: unknown): CalorieInput | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const sex = oneOf(r.sex, ["male", "female"] as const);
  const activity = oneOf(r.activity, Object.keys(ACTIVITY_FACTORS) as ActivityLevel[]);
  const goal = oneOf(r.goal, ["lose", "maintain", "gain"] as const);
  const age = num(r.age);
  const heightCm = num(r.heightCm);
  const weightKg = num(r.weightKg);
  if (!sex || !activity || !goal) return null;
  if (!inRange(age, RANGES.age) || !inRange(heightCm, RANGES.heightCm) || !inRange(weightKg, RANGES.weightKg)) return null;
  return { sex, age: Math.round(age), heightCm, weightKg, activity, goal };
}

export function parseOneRmInput(raw: unknown): OneRmInput | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const weightKg = num(r.weightKg);
  const reps = num(r.reps);
  if (!inRange(weightKg, RANGES.liftKg) || !inRange(reps, RANGES.reps) || !Number.isInteger(reps)) return null;
  return { weightKg, reps };
}

export type CalculatorComputation =
  | { calculator: "bmi"; inputs: BmiInput; result: BmiResult }
  | { calculator: "calorie"; inputs: CalorieInput; result: CalorieResult }
  | { calculator: "onerm"; inputs: OneRmInput; result: OneRmResult };

/** Girdiyi doğrular ve hesaplar; geçersizse null. */
export function compute(calculator: CalculatorKind, rawInputs: unknown): CalculatorComputation | null {
  if (calculator === "bmi") {
    const inputs = parseBmiInput(rawInputs);
    return inputs ? { calculator, inputs, result: calculateBmi(inputs) } : null;
  }
  if (calculator === "calorie") {
    const inputs = parseCalorieInput(rawInputs);
    return inputs ? { calculator, inputs, result: calculateCalories(inputs) } : null;
  }
  if (calculator === "onerm") {
    const inputs = parseOneRmInput(rawInputs);
    return inputs ? { calculator, inputs, result: calculateOneRm(inputs) } : null;
  }
  return null;
}

export const CALCULATOR_TITLES: Record<CalculatorKind, string> = {
  bmi: "Vücut Kitle İndeksi (VKİ)",
  calorie: "Günlük Kalori ve Makro İhtiyacı",
  onerm: "Maksimum Tekrar (1RM)",
};
