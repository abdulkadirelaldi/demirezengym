// QA-01: public sözleşme fonksiyonları (test DB). requestTrial, sendContactMessage, sendCalculatorReport, getQuizResult.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { getQuizResult, requestTrial, sendCalculatorReport, sendContactMessage } from "@/server/actions/public";
import { cleanupQa, createMember, form, uniquePhone, uid } from "../helpers/fixtures";
import { resetRequest } from "../helpers/request-context";

const trialFields = (over: Record<string, string | undefined> = {}): Record<string, string | undefined> & { fullName: string; phone: string } => ({
  fullName: `QA Deneme ${uid()}`, phone: uniquePhone(), kvkkConsent: "on", source: "TRIAL", ...over,
});

beforeAll(cleanupQa);
afterAll(cleanupQa);
beforeEach(() => void resetRequest());

describe("requestTrial", () => {
  it("geçerli talep → Lead (TRIAL), ham IP saklanmaz, KVKK zamanı yazılır, ticari onay ayrı", async () => {
    const f = trialFields({ email: "QA@Example.com" });
    const r = await requestTrial(null, form(f));
    expect(r).toMatchObject({ ok: true });
    const lead = await db.lead.findFirstOrThrow({ where: { fullName: f.fullName } });
    expect(lead).toMatchObject({ source: "TRIAL", phone: f.phone, email: "qa@example.com", marketingConsent: false, status: "NEW" });
    expect(lead.kvkkConsentAt).toBeInstanceOf(Date);
    expect(lead.ipHash).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(lead)).not.toMatch(/10\.\d+\.\d+\.\d+/);
  });

  it("KVKK rızası yoksa red + alan hatası, kayıt yok", async () => {
    const f = trialFields({ kvkkConsent: undefined });
    const r = await requestTrial(null, form(f));
    expect(r?.ok).toBe(false);
    expect(r?.fieldErrors?.kvkkConsent?.[0]).toMatch(/KVKK/);
    expect(await db.lead.count({ where: { fullName: f.fullName } })).toBe(0);
  });

  it("honeypot dolu → sessiz başarı ama kayıt YOK", async () => {
    const f = trialFields({ website: "http://spam.example" });
    const r = await requestTrial(null, form(f));
    expect(r).toMatchObject({ ok: true });
    expect(await db.lead.count({ where: { fullName: f.fullName } })).toBe(0);
  });

  it("hız sınırı: aynı IP'den 10 dk'da 6. talep reddedilir", async () => {
    resetRequest({ ip: `172.16.${Date.now() % 250}.9` });
    const results = [];
    for (let i = 0; i < 6; i++) results.push(await requestTrial(null, form(trialFields())));
    expect(results.slice(0, 5).every((r) => r?.ok)).toBe(true);
    expect(results[5]).toMatchObject({ ok: false, message: expect.stringMatching(/Çok fazla/) });
  });

  it("hız sınırı: aynı telefonla farklı IP'lerden günde 6. talep reddedilir", async () => {
    const phone = uniquePhone();
    const out = [];
    for (let i = 0; i < 6; i++) {
      resetRequest();
      out.push(await requestTrial(null, form(trialFields({ phone }))));
    }
    expect(out.filter((r) => r?.ok)).toHaveLength(5);
    expect(out[5]?.ok).toBe(false);
  });

  it("geçerli davet kodu → source=REFERRAL, ReferralReward PENDING (ödül metni ayarlardan)", async () => {
    const referrer = await createMember({ firstName: "Davetçi" });
    const f = trialFields({ referralCode: referrer.referralCode.toLowerCase() });
    expect(await requestTrial(null, form(f))).toMatchObject({ ok: true });
    const lead = await db.lead.findFirstOrThrow({ where: { fullName: f.fullName }, include: { referralReward: true } });
    expect(lead.source).toBe("REFERRAL");
    expect(lead.referrerId).toBe(referrer.id);
    expect(lead.referralReward).toMatchObject({ status: "PENDING", referrerId: referrer.id });
    expect(lead.referralReward?.rewardText).toBeTruthy();
  });

  it("geçersiz / pasif / davetli kod veya kendi kendini davet → ödül yok, kayıt yine oluşur", async () => {
    const disabled = await createMember({ status: "DISABLED" });
    const invited = await createMember({ status: "INVITED" });
    const self = await createMember();
    const cases = [
      trialFields({ referralCode: "ZZZZZZ" }),
      trialFields({ referralCode: disabled.referralCode }),
      trialFields({ referralCode: invited.referralCode }),
      trialFields({ referralCode: self.referralCode, phone: self.phone }),
    ];
    for (const f of cases) {
      resetRequest();
      expect(await requestTrial(null, form(f))).toMatchObject({ ok: true });
      const lead = await db.lead.findFirstOrThrow({ where: { fullName: f.fullName }, include: { referralReward: true } });
      expect(lead.referralReward).toBeNull();
      expect(lead.source).toBe("TRIAL");
      expect(lead.referralCode).toBe(f.referralCode?.toUpperCase());
    }
  });

  it("davet sistemi kapalıyken ödül oluşmaz", async () => {
    const referrer = await createMember();
    await db.siteSettings.update({ where: { id: "singleton" }, data: { referralEnabled: false } });
    try {
      const f = trialFields({ referralCode: referrer.referralCode });
      await requestTrial(null, form(f));
      const lead = await db.lead.findFirstOrThrow({ where: { fullName: f.fullName }, include: { referralReward: true } });
      expect(lead.referralReward).toBeNull();
    } finally {
      await db.siteSettings.update({ where: { id: "singleton" }, data: { referralEnabled: true } });
    }
  });

  it("QUIZ bağlamı doğrulanır: geçerli cevaplar saklanır, sahte alanlar/geçersiz JSON atılır", async () => {
    const answers = { goal: "rehab", level: "beginner", daysPerWeek: 3, preferredTime: "MORNING", style: "pt", limitation: "injury" };
    const ok = trialFields({ source: "QUIZ", context: JSON.stringify({ ...answers, __proto__x: 1, admin: true }) });
    await requestTrial(null, form(ok));
    const lead = await db.lead.findFirstOrThrow({ where: { fullName: ok.fullName } });
    expect(lead.source).toBe("QUIZ");
    expect(lead.payload).toEqual({ quizAnswers: answers });

    resetRequest();
    const bad = trialFields({ source: "QUIZ", context: "{not json" });
    expect(await requestTrial(null, form(bad))).toMatchObject({ ok: true });
    expect((await db.lead.findFirstOrThrow({ where: { fullName: bad.fullName } })).payload).toBeNull();
  });

  it("PLAN bağlamı: yalnızca yayındaki paket kabul edilir", async () => {
    const plan = await db.plan.findFirstOrThrow({ where: { isPublished: true } });
    const f = trialFields({ source: "PLAN", context: JSON.stringify({ planId: plan.id }) });
    await requestTrial(null, form(f));
    expect((await db.lead.findFirstOrThrow({ where: { fullName: f.fullName } })).interestedPlanId).toBe(plan.id);

    await db.plan.update({ where: { id: plan.id }, data: { isPublished: false } });
    try {
      resetRequest();
      const g = trialFields({ source: "PLAN", interestedPlanId: plan.id });
      await requestTrial(null, form(g));
      expect((await db.lead.findFirstOrThrow({ where: { fullName: g.fullName } })).interestedPlanId).toBeNull();
    } finally {
      await db.plan.update({ where: { id: plan.id }, data: { isPublished: true } });
    }
  });
});

describe("sendContactMessage", () => {
  it("geçerli → Lead(CONTACT); kısa mesaj reddedilir; honeypot sessiz", async () => {
    const name = `QA İletişim ${uid()}`;
    const base = { fullName: name, phone: uniquePhone(), message: "Merhaba, ders saatlerini öğrenebilir miyim?", kvkkConsent: "on" };
    expect(await sendContactMessage(null, form(base))).toMatchObject({ ok: true });
    expect((await db.lead.findFirstOrThrow({ where: { fullName: name } })).source).toBe("CONTACT");
    const short = await sendContactMessage(null, form({ ...base, fullName: `QA K ${uid()}`, message: "kısa" }));
    expect(short?.fieldErrors?.message).toBeDefined();
    const hp = { ...base, fullName: `QA HP ${uid()}`, website: "x" };
    expect(await sendContactMessage(null, form(hp))).toMatchObject({ ok: true });
    expect(await db.lead.count({ where: { fullName: hp.fullName } })).toBe(0);
  });
});

describe("sendCalculatorReport (sunucu yeniden hesaplar)", () => {
  const base = () => ({ fullName: `QA Hesap ${uid()}`, phone: uniquePhone(), email: `qa+${uid()}@qa.example.com`, kvkkConsent: "on" });

  it("istemcinin gönderdiği sahte sonuç yok sayılır; payload sunucu hesabı", async () => {
    const f = { ...base(), calculator: "bmi", inputs: JSON.stringify({ weightKg: 70, heightCm: 175, bmi: 10, category: "underweight", result: { bmi: 10 } }) };
    expect(await sendCalculatorReport(null, form(f))).toMatchObject({ ok: true });
    const lead = await db.lead.findFirstOrThrow({ where: { fullName: f.fullName } });
    expect(lead.source).toBe("CALCULATOR");
    expect(lead.payload).toMatchObject({ calculator: "bmi", inputs: { weightKg: 70, heightCm: 175 }, result: { bmi: 22.9, category: "normal" } });
    expect(JSON.stringify(lead.payload)).not.toMatch(/"bmi":10/);
  });

  it("hesaplayıcı türü değiştirilmiş (manipüle) girdi → red, kayıt yok", async () => {
    const f = { ...base(), calculator: "calorie", inputs: JSON.stringify({ weightKg: 70, heightCm: 175 }) };
    const r = await sendCalculatorReport(null, form(f));
    expect(r).toMatchObject({ ok: false, message: expect.stringMatching(/geçersiz/i) });
    expect(await db.lead.count({ where: { fullName: f.fullName } })).toBe(0);
  });

  it("aralık dışı / JSON olmayan girdi reddedilir", async () => {
    for (const inputs of [JSON.stringify({ weightKg: 5000, reps: 3 }), "not-json", JSON.stringify([1, 2])]) {
      const f = { ...base(), calculator: "onerm", inputs };
      expect((await sendCalculatorReport(null, form(f)))?.ok).toBe(false);
      expect(await db.lead.count({ where: { fullName: f.fullName } })).toBe(0);
    }
  });

  it("e-posta zorunlu; honeypot sessiz", async () => {
    const f = { ...base(), email: "", calculator: "bmi", inputs: JSON.stringify({ weightKg: 70, heightCm: 175 }) };
    expect((await sendCalculatorReport(null, form(f)))?.fieldErrors?.email).toBeDefined();
    const hp = { ...base(), calculator: "bmi", inputs: "{}", website: "bot" };
    expect(await sendCalculatorReport(null, form(hp))).toMatchObject({ ok: true });
    expect(await db.lead.count({ where: { fullName: hp.fullName } })).toBe(0);
  });
});

describe("getQuizResult", () => {
  it("DB'deki yayınlanmış katalogla eşleştirir, aday oluşturmaz", async () => {
    const before = await db.lead.count();
    const r = await getQuizResult({ goal: "rehab", level: "beginner", daysPerWeek: 2, preferredTime: "AFTERNOON", style: "pt", limitation: "injury" });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.result.weeklyPlan).toHaveLength(2);
    expect(r.result.services.map((s) => s.slug)).toContain("fizyoterapi");
    expect(await db.lead.count()).toBe(before);
  });

  it("yayından kaldırılmış hizmet önerilmez", async () => {
    await db.service.update({ where: { slug: "fizyoterapi" }, data: { isPublished: false } });
    try {
      const r = await getQuizResult({ goal: "rehab", level: "beginner", daysPerWeek: 2, preferredTime: "AFTERNOON", style: "pt", limitation: "injury" });
      expect(r.ok && r.result.services.map((s) => s.slug)).not.toContain("fizyoterapi");
    } finally {
      await db.service.update({ where: { slug: "fizyoterapi" }, data: { isPublished: true } });
    }
  });

  it("geçersiz cevap reddedilir", async () => {
    // @ts-expect-error bilerek hatalı
    expect(await getQuizResult({ goal: "x" })).toMatchObject({ ok: false });
  });

  it("IP başına hız sınırı (30 / 10 dk)", async () => {
    const a = { goal: "muscle", level: "beginner", daysPerWeek: 3, preferredTime: "MORNING", style: "solo", limitation: "none" } as const;
    const rs = [];
    for (let i = 0; i < 31; i++) rs.push(await getQuizResult(a));
    expect(rs.slice(0, 30).every((r) => r.ok)).toBe(true);
    expect(rs[30].ok).toBe(false);
  });
});
