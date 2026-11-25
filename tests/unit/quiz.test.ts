import { describe, expect, it } from "vitest";
import { buildQuizPlan, buildQuizResult, goalTagWeights, rankByTags } from "@/lib/quiz";
import type { PlanItem, QuizAnswers, ServiceListItem, TrainerListItem } from "@/server/queries/types";

const base: QuizAnswers = { goal: "fat_loss", level: "beginner", daysPerWeek: 3, preferredTime: "EVENING", style: "group", limitation: "none" };

const svc = (id: string, tags: string[]): ServiceListItem => ({ id, slug: id, title: id, summary: "", icon: null, cover: null, tags: tags as ServiceListItem["tags"] });
const trn = (id: string, tags: string[]): TrainerListItem => ({ id, slug: id, name: id, title: "", photo: null, specialties: tags as TrainerListItem["specialties"], instagramUrl: null });
const plan = (id: string, tags: string[], featured = false): PlanItem => ({ id, slug: id, name: id, period: "MONTHLY", durationDays: 30, priceKurus: null, oldPriceKurus: null, features: [], isFeatured: featured, tags: tags as PlanItem["tags"] });

describe("goalTagWeights", () => {
  it("ana hedef en yüksek ağırlık", () => {
    const w = goalTagWeights(base);
    expect(w.fat_loss).toBe(3);
    expect(w.conditioning).toBeGreaterThan(w.muscle);
  });
  it("sakatlık → rehab/mobilite ağırlığı", () => {
    const w = goalTagWeights({ ...base, limitation: "injury" });
    expect(w.rehab).toBeGreaterThanOrEqual(2);
    expect(w.mobility).toBeGreaterThanOrEqual(1);
  });
});

describe("buildQuizPlan", () => {
  it.each([2, 3, 4, 5, 6] as const)("haftalık plan %i gün", (n) => {
    const p = buildQuizPlan({ ...base, daysPerWeek: n });
    expect(p.weeklyPlan).toHaveLength(n);
    expect(new Set(p.weeklyPlan.map((d) => d.day)).size).toBe(n);
  });
  it("başlık ve özet; garanti dili yok, değişkenlik notu var", () => {
    const p = buildQuizPlan(base);
    expect(p.headline).toMatch(/Yağ yakımı/);
    expect(p.summary).toMatch(/kişiden kişiye değişir/);
    expect(`${p.headline} ${p.summary}`).not.toMatch(/garanti|kesin sonuç|en iyi/i);
  });
  it("kısıt varsa hekim önerisi eklenir ve yüksek etkili seans yok", () => {
    const p = buildQuizPlan({ ...base, limitation: "injury", style: "solo" });
    expect(p.summary).toMatch(/hekim/);
    expect(p.weeklyPlan.map((d) => d.focus).join(" ")).not.toMatch(/WOD|interval/i);
  });
});

describe("rankByTags / buildQuizResult", () => {
  it("skora göre sıralar, en fazla 2", () => {
    const w = goalTagWeights(base);
    const r = rankByTags([svc("a", ["muscle"]), svc("b", ["fat_loss", "conditioning"]), svc("c", ["fat_loss"])], (s) => s.tags, w, 2);
    expect(r.map((x) => x.id)).toEqual(["b", "c"]);
  });
  it("eşleşme yoksa ilk öğelere düşer", () => {
    const w = goalTagWeights(base);
    expect(rankByTags([svc("x", []), svc("y", [])], (s) => s.tags, w, 2).map((s) => s.id)).toEqual(["x", "y"]);
  });
  it("paketlerde öne çıkan önce", () => {
    const res = buildQuizResult(base, {
      services: [svc("s1", ["fat_loss"])],
      trainers: [trn("t1", ["conditioning"]), trn("t2", ["fat_loss"]), trn("t3", ["muscle"])],
      plans: [plan("p1", ["fat_loss", "conditioning"]), plan("p2", ["fat_loss"], true), plan("p3", ["muscle"])],
    });
    expect(res.plans.map((p) => p.id)).toEqual(["p2", "p1"]);
    expect(res.trainers).toHaveLength(2);
    expect(res.services).toHaveLength(1);
    expect(res.weeklyPlan).toHaveLength(3);
  });
});

describe("sakatlık (limitation=injury) → rehab hizmeti", () => {
  const catalog = {
    services: [svc("vg", ["muscle", "strength", "competition"]), svc("fitness", ["fat_loss", "conditioning", "strength", "muscle"]), svc("crossfit", ["conditioning", "fat_loss", "strength"]), svc("fizyo", ["rehab", "mobility"])],
    trainers: [],
    plans: [],
  };
  it.each(["muscle", "strength", "competition", "fat_loss", "conditioning", "nutrition", "mobility", "rehab"] as const)("hedef=%s → fizyoterapi ilk iki hizmette", (goal) => {
    const r = buildQuizResult({ ...base, goal, limitation: "injury", style: "solo" }, catalog);
    expect(r.services.map((s) => s.id)).toContain("fizyo");
    expect(r.services.length).toBeLessThanOrEqual(2);
  });
  it("eşit skorda rehab etiketli öğe önce gelir", () => {
    const w = goalTagWeights({ ...base, goal: "mobility", limitation: "injury" });
    w.mobility = 0; w.rehab = 1; w.strength = 1;
    const r = rankByTags([svc("a", ["strength"]), svc("b", ["rehab"])], (s) => s.tags, w, 2, "rehab");
    expect(r[0].id).toBe("b");
  });
});
