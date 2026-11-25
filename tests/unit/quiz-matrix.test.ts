// QA-01: program testi — her hedef/kısıt/stil kombinasyonu için anlamlı ve tutarlı sonuç.
import { describe, expect, it } from "vitest";
import { GOAL_TITLES, buildQuizPlan, buildQuizResult, goalTagWeights } from "@/lib/quiz";
import { quizAnswersSchema } from "@/lib/validation";
import { GOAL_TAGS, type PlanItem, type QuizAnswers, type ServiceListItem, type TrainerListItem } from "@/server/queries/types";

// Seed'deki gerçek katalog etiketleri (prisma/seed.ts)
const svc = (slug: string, tags: string[]): ServiceListItem => ({ id: slug, slug, title: slug, summary: "", icon: null, cover: null, tags: tags as ServiceListItem["tags"] });
const SERVICES = [
  svc("fitness", ["fat_loss", "conditioning", "strength", "muscle"]),
  svc("vucut-gelistirme", ["muscle", "strength", "competition"]),
  svc("reformer-pilates", ["mobility", "rehab", "conditioning"]),
  svc("musabaka-hazirligi", ["competition", "muscle", "nutrition"]),
  svc("fizyoterapi", ["rehab", "mobility"]),
  svc("sporcu-beslenmesi", ["nutrition", "fat_loss", "muscle", "competition"]),
  svc("crossfit", ["conditioning", "fat_loss", "strength"]),
];
const trn = (slug: string, tags: string[]): TrainerListItem => ({ id: slug, slug, name: slug, title: "", photo: null, specialties: tags as TrainerListItem["specialties"], instagramUrl: null });
const TRAINERS = [trn("egitmen-1", ["muscle", "strength", "fat_loss"]), trn("egitmen-2", ["mobility", "rehab", "conditioning"]), trn("egitmen-3", ["conditioning", "fat_loss", "strength"])];
const plan = (slug: string, tags: string[], f = false): PlanItem => ({ id: slug, slug, name: slug, period: "MONTHLY", durationDays: 30, priceKurus: null, oldPriceKurus: null, features: [], isFeatured: f, tags: tags as PlanItem["tags"] });
const PLANS = [
  plan("aylik", ["fat_loss", "muscle", "strength", "conditioning"]),
  plan("3-aylik", ["fat_loss", "muscle", "strength", "conditioning", "nutrition"], true),
  plan("yillik", ["muscle", "strength", "competition", "fat_loss"]),
  plan("pilates-8", ["mobility", "rehab", "conditioning"]),
];
const CATALOG = { services: SERVICES, trainers: TRAINERS, plans: PLANS };

const base: QuizAnswers = { goal: "muscle", level: "intermediate", daysPerWeek: 4, preferredTime: "MORNING", style: "solo", limitation: "none" };

/** Ana hedefe göre en anlamlı (beklenen ilk) hizmet */
const EXPECTED_TOP: Record<(typeof GOAL_TAGS)[number], string[]> = {
  fat_loss: ["fitness", "crossfit", "sporcu-beslenmesi"],
  muscle: ["vucut-gelistirme", "fitness", "musabaka-hazirligi", "sporcu-beslenmesi"],
  strength: ["vucut-gelistirme", "fitness", "crossfit"],
  mobility: ["reformer-pilates", "fizyoterapi"],
  competition: ["musabaka-hazirligi", "sporcu-beslenmesi", "vucut-gelistirme"],
  rehab: ["fizyoterapi", "reformer-pilates"],
  nutrition: ["sporcu-beslenmesi", "fitness"],
  conditioning: ["crossfit", "fitness", "reformer-pilates"],
};

describe("her hedef için anlamlı sonuç", () => {
  it.each(GOAL_TAGS.map((g) => [g]))("%s", (goal) => {
    const r = buildQuizResult({ ...base, goal }, CATALOG);
    expect(r.headline.startsWith(GOAL_TITLES[goal])).toBe(true);
    expect(r.services.length).toBeGreaterThan(0);
    expect(r.services.length).toBeLessThanOrEqual(2);
    expect(r.trainers.length).toBeLessThanOrEqual(2);
    expect(r.plans.length).toBeLessThanOrEqual(2);
    expect(EXPECTED_TOP[goal]).toContain(r.services[0].slug);
    // Eşleşen her hizmet ana hedefle ya da ağırlığı pozitif bir etiketle ilişkili olmalı
    const w = goalTagWeights({ ...base, goal });
    for (const s of r.services) expect(s.tags.some((t) => w[t] > 0)).toBe(true);
    expect(r.summary).toMatch(/kişiden kişiye değişir/);
    expect(`${r.headline} ${r.summary} ${r.weeklyPlan.map((d) => d.focus).join(" ")}`).not.toMatch(/garanti|kesin sonuç|en iyi/i);
  });
});

describe("daysPerWeek kadar gün, sıralı ve tekrarsız", () => {
  const DAY_ORDER = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
  for (const goal of GOAL_TAGS) {
    for (const n of [2, 3, 4, 5, 6] as const) {
      it(`${goal} × ${n} gün`, () => {
        const p = buildQuizPlan({ ...base, goal, daysPerWeek: n });
        expect(p.weeklyPlan).toHaveLength(n);
        const idx = p.weeklyPlan.map((d) => DAY_ORDER.indexOf(d.day));
        expect(idx.every((i) => i >= 0)).toBe(true);
        expect([...idx].sort((a, b) => a - b)).toEqual(idx);
        expect(new Set(idx).size).toBe(n);
        for (const d of p.weeklyPlan) expect(d.focus.trim().length).toBeGreaterThan(5);
      });
    }
  }
});

describe("limitation=injury → rehab/fizyoterapi önceliği", () => {
  it.each(GOAL_TAGS.map((g) => [g]))("hedef %s + sakatlık", (goal) => {
    const w = goalTagWeights({ ...base, goal, limitation: "injury" });
    const wNone = goalTagWeights({ ...base, goal, limitation: "none" });
    expect(w.rehab).toBeGreaterThan(wNone.rehab);
    expect(w.rehab).toBeGreaterThanOrEqual(2);
    const r = buildQuizResult({ ...base, goal, limitation: "injury", style: "solo" }, CATALOG);
    expect(r.summary).toMatch(/hekim/);
    expect(r.weeklyPlan.map((d) => d.focus).join(" ")).not.toMatch(/WOD|interval|crossfit/i);
  });

  it("düşük etkili hedeflerde (mobilite/rehab/kondisyon/yağ yakımı) fizyoterapi veya pilates önerilir", () => {
    for (const goal of ["mobility", "rehab", "conditioning", "fat_loss"] as const) {
      const r = buildQuizResult({ ...base, goal, limitation: "injury" }, CATALOG);
      const slugs = [...r.services.map((s) => s.slug), ...r.plans.map((p) => p.slug), ...r.trainers.map((t) => t.slug)];
      expect(slugs.some((s) => ["fizyoterapi", "reformer-pilates", "pilates-8", "egitmen-2"].includes(s)), `${goal}: ${slugs}`).toBe(true);
    }
  });

  it("rehab hedefi + sakatlık → fizyoterapi ilk iki hizmette, pilates eğitmeni ilk", () => {
    // Not: fizyoterapi ve reformer-pilates eşit skor alır (7,5); eşitlikte sortOrder belirler → pilates önce.
    const r = buildQuizResult({ ...base, goal: "rehab", limitation: "injury" }, CATALOG);
    expect(r.services.map((s) => s.slug)).toContain("fizyoterapi");
    expect(r.trainers[0].slug).toBe("egitmen-2");
  });

  it("doğum sonrası ve ileri yaş → mobilite ağırlığı artar, hekim önerisi", () => {
    for (const limitation of ["postpartum", "senior"] as const) {
      const w = goalTagWeights({ ...base, goal: "fat_loss", limitation });
      expect(w.mobility).toBeGreaterThanOrEqual(2);
      expect(buildQuizPlan({ ...base, limitation }).summary).toMatch(/hekim/);
    }
  });
});

describe("stil ve seviye", () => {
  it("grup stili planına grup dersi ekler", () => {
    const p = buildQuizPlan({ ...base, style: "group", daysPerWeek: 4 });
    expect(p.weeklyPlan.filter((d) => d.focus.startsWith("Grup dersi")).length).toBe(2);
  });
  it("başlangıç seviyesi teknik vurgusu, ileri seviye ilerleyici yüklenme", () => {
    expect(buildQuizPlan({ ...base, level: "beginner" }).weeklyPlan[0].focus).toMatch(/teknik odaklı/);
    expect(buildQuizPlan({ ...base, level: "advanced" }).weeklyPlan[0].focus).toMatch(/ilerleyici/);
  });
  it("tercih edilen saat ve stil özete yansır", () => {
    expect(buildQuizPlan({ ...base, preferredTime: "EVENING", style: "pt" }).summary).toMatch(/akşam.*kişisel antrenör/);
  });
  it("boş katalogda çökmez", () => {
    const r = buildQuizResult(base, { services: [], trainers: [], plans: [] });
    expect(r).toMatchObject({ services: [], trainers: [], plans: [] });
    expect(r.weeklyPlan).toHaveLength(4);
  });
});

describe("quizAnswersSchema (sunucuya gelen cevaplar)", () => {
  it("geçerli cevap", () => expect(quizAnswersSchema.safeParse(base).success).toBe(true));
  it.each([
    [{ ...base, goal: "hack" }],
    [{ ...base, daysPerWeek: 7 }],
    [{ ...base, daysPerWeek: "4" }],
    [{ ...base, limitation: "diabetes" }],
    [{ ...base, style: undefined }],
  ])("geçersiz: %o", (bad) => expect(quizAnswersSchema.safeParse(bad).success).toBe(false));
});
