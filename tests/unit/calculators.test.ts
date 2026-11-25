import { describe, expect, it } from "vitest";
import { brzycki, calculateBmi, calculateCalories, calculateOneRm, compute, epley, mifflinStJeor } from "@/lib/calculators";

describe("VKİ", () => {
  it("70 kg / 175 cm → 22,9 normal", () => {
    const r = calculateBmi({ weightKg: 70, heightCm: 175 });
    expect(r.bmi).toBe(22.9);
    expect(r.category).toBe("normal");
    expect(r.healthyWeightKg.min).toBeCloseTo(56.7, 1);
    expect(r.healthyWeightKg.max).toBeCloseTo(76.3, 1);
  });
  it("kategori sınırları", () => {
    expect(calculateBmi({ weightKg: 50, heightCm: 175 }).category).toBe("underweight");
    expect(calculateBmi({ weightKg: 80, heightCm: 175 }).category).toBe("overweight");
    expect(calculateBmi({ weightKg: 100, heightCm: 175 }).category).toBe("obese");
  });
});

describe("Mifflin-St Jeor", () => {
  it("erkek ve kadın formülü", () => {
    expect(mifflinStJeor("male", 30, 180, 80)).toBe(1780);
    expect(mifflinStJeor("female", 30, 165, 60)).toBeCloseTo(1320.25, 2);
  });
  it("koruma hedefi: tdee = bmr × katsayı, makrolar tutarlı", () => {
    const r = calculateCalories({ sex: "male", age: 30, heightCm: 180, weightKg: 80, activity: "moderate", goal: "maintain" });
    expect(r.bmr).toBe(1780);
    expect(r.tdee).toBe(Math.round(1780 * 1.55));
    expect(r.target).toBe(2760);
    expect(r.macros.proteinG).toBe(128);
    const kcal = r.macros.proteinG * 4 + r.macros.fatG * 9 + r.macros.carbsG * 4;
    expect(Math.abs(kcal - r.target)).toBeLessThan(15);
  });
  it("kilo verme bazal metabolizmanın altına inmez", () => {
    const r = calculateCalories({ sex: "female", age: 40, heightCm: 160, weightKg: 55, activity: "sedentary", goal: "lose" });
    expect(r.target).toBeGreaterThanOrEqual(r.bmr - 10);
  });
});

describe("1RM", () => {
  it("1 tekrar = kaldırılan ağırlık", () => {
    expect(calculateOneRm({ weightKg: 100, reps: 1 }).oneRm).toBe(100);
  });
  it("Epley + Brzycki ortalaması", () => {
    const r = calculateOneRm({ weightKg: 100, reps: 5 });
    expect(epley(100, 5)).toBeCloseTo(116.67, 1);
    expect(brzycki(100, 5)).toBeCloseTo(112.5, 1);
    expect(r.oneRm).toBe(114.5);
    expect(r.table.map((t) => t.percent)).toEqual([95, 90, 85, 80, 75, 70, 65, 60, 55, 50]);
    expect(r.table[0].weightKg).toBe(109);
    expect(r.table.at(-1)!.weightKg).toBe(57.5);
    expect(r.table[0].reps).toBe(2);
  });
});

describe("compute (sunucu yeniden hesaplaması)", () => {
  it("geçerli girdi", () => {
    expect(compute("bmi", { weightKg: "70", heightCm: "175" })?.calculator).toBe("bmi");
    expect(compute("onerm", { weightKg: 60, reps: 8 })?.calculator).toBe("onerm");
  });
  it("aralık dışı / eksik / sahte girdiler reddedilir", () => {
    expect(compute("bmi", { weightKg: 5, heightCm: 175 })).toBeNull();
    expect(compute("bmi", null)).toBeNull();
    expect(compute("calorie", { sex: "x", age: 30, heightCm: 180, weightKg: 80, activity: "moderate", goal: "maintain" })).toBeNull();
    expect(compute("onerm", { weightKg: 100, reps: 20 })).toBeNull();
    expect(compute("onerm", { weightKg: 100, reps: 2.5 })).toBeNull();
    // @ts-expect-error bilinmeyen hesaplayıcı
    expect(compute("evil", {})).toBeNull();
  });
});
