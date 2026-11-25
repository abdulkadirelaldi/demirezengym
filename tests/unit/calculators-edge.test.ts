// QA-01: hesaplayıcıların sınır değerleri, bilinen referans değerler ve geçersiz girdiler.
import { describe, expect, it } from "vitest";
import {
  ACTIVITY_FACTORS, RANGES, calculateBmi, calculateCalories, calculateOneRm, compute, mifflinStJeor, parseBmiInput,
  parseCalorieInput, parseOneRmInput,
} from "@/lib/calculators";

/** heightCm için tam hedef VKİ'yi veren kilo. */
const weightFor = (bmi: number, heightCm = 180) => bmi * (heightCm / 100) ** 2;

describe("VKİ kategori sınırları (WHO: <18,5 | 18,5–24,9 | 25–29,9 | ≥30)", () => {
  it.each([
    [18.4, "underweight"],
    [18.5, "normal"],
    [24.9, "normal"],
    [25.0, "overweight"],
    [29.9, "overweight"],
    [30.0, "obese"],
    [45.0, "obese"],
  ] as const)("VKİ %d → %s", (bmi, cat) => {
    const r = calculateBmi({ weightKg: weightFor(bmi), heightCm: 180 });
    expect(r.bmi).toBeCloseTo(bmi, 1);
    expect(r.category).toBe(cat);
  });

  it("etiketler Türkçe", () => {
    expect(calculateBmi({ weightKg: 70, heightCm: 175 }).label).toBe("Normal");
    expect(calculateBmi({ weightKg: 120, heightCm: 175 }).label).toBe("Obez");
  });

  it("sağlıklı kilo aralığı boya göre (180 cm → 59,9–80,7 kg)", () => {
    const r = calculateBmi({ weightKg: 80, heightCm: 180 });
    expect(r.healthyWeightKg).toEqual({ min: 59.9, max: 80.7 });
  });
});

describe("Mifflin-St Jeor bilinen değerler", () => {
  it.each([
    ["male", 25, 175, 70, 1673.75],
    ["female", 25, 165, 55, 1295.25],
    ["male", 50, 190, 100, 1942.5],
    ["female", 60, 155, 70, 1207.75],
  ] as const)("%s %d yaş %d cm %d kg → %d kcal", (sex, age, h, w, bmr) => {
    expect(mifflinStJeor(sex, age, h, w)).toBeCloseTo(bmr, 2);
  });

  it("erkek − kadın farkı her zaman 166 kcal", () => {
    expect(mifflinStJeor("male", 33, 170, 66) - mifflinStJeor("female", 33, 170, 66)).toBe(166);
  });

  it("aktivite katsayıları sıralı ve standart", () => {
    expect(Object.values(ACTIVITY_FACTORS)).toEqual([1.2, 1.375, 1.55, 1.725, 1.9]);
  });

  it("hedefler: verme < koruma < alma; makrolar kaloriye uyar; hiçbir değer negatif değil", () => {
    const base = { sex: "female", age: 28, heightCm: 168, weightKg: 62, activity: "light" } as const;
    const lose = calculateCalories({ ...base, goal: "lose" });
    const keep = calculateCalories({ ...base, goal: "maintain" });
    const gain = calculateCalories({ ...base, goal: "gain" });
    expect(lose.target).toBeLessThan(keep.target);
    expect(keep.target).toBeLessThan(gain.target);
    for (const r of [lose, keep, gain]) {
      expect(r.target % 10).toBe(0);
      const { proteinG, fatG, carbsG } = r.macros;
      expect(Math.min(proteinG, fatG, carbsG)).toBeGreaterThanOrEqual(0);
      expect(Math.abs(proteinG * 4 + fatG * 9 + carbsG * 4 - r.target)).toBeLessThan(15);
    }
    expect(lose.macros.proteinG).toBe(124); // 2,0 g/kg
    expect(gain.macros.proteinG).toBe(112); // 1,8 g/kg
  });

  it("uç değerler (en hafif/en ağır, en genç/en yaşlı) sonlu sonuç verir", () => {
    for (const [w, h, a] of [[30, 120, 15], [300, 230, 90], [30, 230, 90], [300, 120, 15]]) {
      for (const sex of ["male", "female"] as const) {
        const r = calculateCalories({ sex, age: a, heightCm: h, weightKg: w, activity: "very_active", goal: "lose" });
        expect(Number.isFinite(r.target)).toBe(true);
        expect(r.macros.carbsG).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe("1RM (Epley + Brzycki)", () => {
  it.each([
    [80, 10, 106.5], // Epley 106,67 · Brzycki 106,67
    [60, 8, 75], // Epley 76 · Brzycki 74,48 → 75,24
    [140, 3, 151], // Epley 154 · Brzycki 148,24 → 151,12
  ])("%d kg × %d tekrar → ~%d kg", (w, reps, expected) => {
    expect(calculateOneRm({ weightKg: w, reps }).oneRm).toBe(expected);
  });

  it("tablo azalan ve 0,5 kg'a yuvarlı; %50 ≈ 1RM'nin yarısı", () => {
    const r = calculateOneRm({ weightKg: 100, reps: 6 });
    const weights = r.table.map((t) => t.weightKg);
    expect([...weights].sort((a, b) => b - a)).toEqual(weights);
    for (const w of weights) expect((w * 2) % 1).toBe(0);
    expect(r.table.at(-1)!.weightKg).toBeCloseTo(r.oneRm / 2, 0);
    expect(r.table.map((t) => t.reps)).toEqual([...r.table.map((t) => t.reps)].sort((a, b) => a - b));
  });

  it("izin verilen en yüksek tekrar (12) için sonlu ve pozitif", () => {
    const r = calculateOneRm({ weightKg: 50, reps: 12 });
    expect(r.brzycki).toBe(72);
    expect(r.oneRm).toBeGreaterThan(50);
  });
});

describe("girdi ayrıştırma (sunucu tarafı doğrulama)", () => {
  it("aralık sınırları dahil, dışı reddedilir", () => {
    expect(parseBmiInput({ weightKg: RANGES.weightKg.min, heightCm: RANGES.heightCm.min })).not.toBeNull();
    expect(parseBmiInput({ weightKg: RANGES.weightKg.max, heightCm: RANGES.heightCm.max })).not.toBeNull();
    expect(parseBmiInput({ weightKg: 29.9, heightCm: 170 })).toBeNull();
    expect(parseBmiInput({ weightKg: 70, heightCm: 230.1 })).toBeNull();
  });

  it("virgüllü ondalık kabul edilir; NaN/Infinity/metin/boş reddedilir", () => {
    expect(parseBmiInput({ weightKg: "70,5", heightCm: "175" })).toEqual({ weightKg: 70.5, heightCm: 175 });
    for (const bad of [NaN, Infinity, -Infinity, "abc", "", " ", null, undefined, [], {}, "70kg", "1e3"]) {
      expect(parseBmiInput({ weightKg: bad, heightCm: 175 })).toBeNull();
    }
  });

  it("kalori: cinsiyet/aktivite/hedef yalnızca izinli değerler; yaş yuvarlanır", () => {
    const ok = { sex: "male", age: "30.6", heightCm: 180, weightKg: 80, activity: "moderate", goal: "gain" };
    expect(parseCalorieInput(ok)?.age).toBe(31);
    expect(parseCalorieInput({ ...ok, activity: "__proto__" })).toBeNull();
    expect(parseCalorieInput({ ...ok, goal: "LOSE" })).toBeNull();
    expect(parseCalorieInput({ ...ok, age: 14 })).toBeNull();
    expect(parseCalorieInput({ ...ok, age: 91 })).toBeNull();
    expect(parseCalorieInput("not-an-object")).toBeNull();
  });

  it("1RM: tekrar tam sayı ve 1–12; ağırlık 1–500", () => {
    expect(parseOneRmInput({ weightKg: 1, reps: 1 })).not.toBeNull();
    expect(parseOneRmInput({ weightKg: 500, reps: 12 })).not.toBeNull();
    expect(parseOneRmInput({ weightKg: 0, reps: 5 })).toBeNull();
    expect(parseOneRmInput({ weightKg: 501, reps: 5 })).toBeNull();
    expect(parseOneRmInput({ weightKg: 100, reps: 0 })).toBeNull();
    expect(parseOneRmInput({ weightKg: 100, reps: 13 })).toBeNull();
  });

  it("compute istemcinin gönderdiği sonuç alanlarını yok sayar (yeniden hesaplar)", () => {
    const c = compute("bmi", { weightKg: 70, heightCm: 175, bmi: 99, category: "obese", result: { bmi: 1 } });
    expect(c).toMatchObject({ calculator: "bmi", inputs: { weightKg: 70, heightCm: 175 }, result: { bmi: 22.9, category: "normal" } });
    expect(Object.keys(c!.inputs).sort()).toEqual(["heightCm", "weightKg"]);
  });
});
