// QA-01: zod şemaları — uzunluk sınırları, honeypot, KVKK rızası, normalizasyon.
import { describe, expect, it } from "vitest";
import { addDaysToKey, todayKey } from "@/lib/time";
import {
  acceptInviteSchema, calculatorReportSchema, contactSchema, formDataToObject, memberProfileSchema, postSchema,
  progressEntrySchema, settingsSchema, tlToKurusField, toFieldErrors, trialRequestSchema,
} from "@/lib/validation";

const trial = { fullName: "Ayşe Yılmaz", phone: "0532 123 45 67", kvkkConsent: "on", source: "TRIAL" };

describe("trialRequestSchema", () => {
  it("geçerli: telefon E.164'e, ticari ileti onayı ayrı ve isteğe bağlı (varsayılan false)", () => {
    const r = trialRequestSchema.parse(trial);
    expect(r.phone).toBe("+905321234567");
    expect(r.marketingConsent).toBe(false);
    expect(trialRequestSchema.parse({ ...trial, marketingConsent: "on" }).marketingConsent).toBe(true);
  });
  it("KVKK rızası zorunlu ('on' dışında her şey reddedilir)", () => {
    for (const v of [undefined, "", "off", "true", "1", "ON"]) {
      const r = trialRequestSchema.safeParse({ ...trial, kvkkConsent: v });
      expect(r.success, String(v)).toBe(false);
      if (!r.success) expect(toFieldErrors(r.error).kvkkConsent?.[0]).toMatch(/KVKK/);
    }
  });
  it("honeypot dolu → şema reddeder", () => {
    expect(trialRequestSchema.safeParse({ ...trial, website: "http://spam" }).success).toBe(false);
    expect(trialRequestSchema.safeParse({ ...trial, website: "   " }).success).toBe(true);
  });
  it("uzunluk sınırları: ad 3–100, mesaj ≤1000, context ≤4000, referans kodu ≤16", () => {
    expect(trialRequestSchema.safeParse({ ...trial, fullName: "Al" }).success).toBe(false);
    expect(trialRequestSchema.safeParse({ ...trial, fullName: "x".repeat(100) }).success).toBe(true);
    expect(trialRequestSchema.safeParse({ ...trial, fullName: "x".repeat(101) }).success).toBe(false);
    expect(trialRequestSchema.safeParse({ ...trial, message: "m".repeat(1000) }).success).toBe(true);
    expect(trialRequestSchema.safeParse({ ...trial, message: "m".repeat(1001) }).success).toBe(false);
    expect(trialRequestSchema.safeParse({ ...trial, context: "c".repeat(4001) }).success).toBe(false);
    expect(trialRequestSchema.safeParse({ ...trial, referralCode: "A".repeat(17) }).success).toBe(false);
    expect(trialRequestSchema.parse({ ...trial, referralCode: " demrzn " }).referralCode).toBe("DEMRZN");
  });
  it("yalnızca boşluktan oluşan ad reddedilir; ad kırpılır", () => {
    expect(trialRequestSchema.safeParse({ ...trial, fullName: "      " }).success).toBe(false);
    expect(trialRequestSchema.parse({ ...trial, fullName: "  Ali Veli  " }).fullName).toBe("Ali Veli");
  });
  it("tercih edilen tarih bugün..+30 gün; zaman dilimi enum; kaynak enum", () => {
    expect(trialRequestSchema.safeParse({ ...trial, preferredDate: todayKey() }).success).toBe(true);
    expect(trialRequestSchema.safeParse({ ...trial, preferredDate: addDaysToKey(todayKey(), 30) }).success).toBe(true);
    expect(trialRequestSchema.safeParse({ ...trial, preferredDate: addDaysToKey(todayKey(), 31) }).success).toBe(false);
    expect(trialRequestSchema.safeParse({ ...trial, preferredDate: addDaysToKey(todayKey(), -1) }).success).toBe(false);
    expect(trialRequestSchema.safeParse({ ...trial, preferredTimeSlot: "NIGHT" }).success).toBe(false);
    expect(trialRequestSchema.safeParse({ ...trial, source: "CONTACT" }).success).toBe(false);
    expect(trialRequestSchema.safeParse({ ...trial, source: "CALCULATOR" }).success).toBe(false);
  });
  it("e-posta küçük harfe çevrilir, geçersiz reddedilir; plan kimliği yalnızca alfanümerik", () => {
    expect(trialRequestSchema.parse({ ...trial, email: " AYSE@Example.COM " }).email).toBe("ayse@example.com");
    expect(trialRequestSchema.safeParse({ ...trial, email: "ayse@" }).success).toBe(false);
    expect(trialRequestSchema.safeParse({ ...trial, interestedPlanId: "abc'; drop" }).success).toBe(false);
  });
  it("sabit hat reddedilir", () => {
    expect(trialRequestSchema.safeParse({ ...trial, phone: "0362 444 55 66" }).success).toBe(false);
  });
});

describe("contact / calculator report", () => {
  const c = { fullName: "Ali Veli", phone: "05321234567", message: "Merhaba, bilgi almak istiyorum.", kvkkConsent: "on" };
  it("iletişim: mesaj 10–2000", () => {
    expect(contactSchema.safeParse(c).success).toBe(true);
    expect(contactSchema.safeParse({ ...c, message: "kısa" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...c, message: "m".repeat(2001) }).success).toBe(false);
    expect(contactSchema.safeParse({ ...c, website: "x" }).success).toBe(false);
  });
  it("hesaplayıcı raporu: e-posta zorunlu, hesaplayıcı enum, inputs ≤2000", () => {
    const r = { fullName: "Ali Veli", phone: "05321234567", email: "a@b.co", calculator: "bmi", inputs: "{}", kvkkConsent: "on" };
    expect(calculatorReportSchema.safeParse(r).success).toBe(true);
    expect(calculatorReportSchema.safeParse({ ...r, email: "" }).success).toBe(false);
    expect(calculatorReportSchema.safeParse({ ...r, calculator: "tdee" }).success).toBe(false);
    expect(calculatorReportSchema.safeParse({ ...r, inputs: "x".repeat(2001) }).success).toBe(false);
  });
});

describe("üye şemaları", () => {
  const tok = "a".repeat(43);
  it("davet kabul: şifre ≥8, yaygın değil, eşleşmeli, KVKK", () => {
    expect(acceptInviteSchema.safeParse({ token: tok, password: "Halter-Kirmizi-7", passwordConfirm: "Halter-Kirmizi-7", kvkkConsent: "on" }).success).toBe(true);
    const bad = [
      { password: "kisa1", passwordConfirm: "kisa1" },
      { password: "12345678", passwordConfirm: "12345678" },
      { password: "Galatasaray", passwordConfirm: "Galatasaray" },
      { password: "Halter-Kirmizi-7", passwordConfirm: "Halter-Kirmizi-8" },
    ];
    for (const b of bad) expect(acceptInviteSchema.safeParse({ token: tok, kvkkConsent: "on", ...b }).success).toBe(false);
    expect(acceptInviteSchema.safeParse({ token: tok, password: "Halter-Kirmizi-7", passwordConfirm: "Halter-Kirmizi-7" }).success).toBe(false);
  });
  it("ilerleme: en az bir ölçüm, gelecek tarih yok, aralıklar", () => {
    expect(progressEntrySchema.safeParse({ recordedOn: todayKey(), weightKg: "80,5" }).success).toBe(true);
    expect(progressEntrySchema.safeParse({ recordedOn: todayKey() }).success).toBe(false);
    expect(progressEntrySchema.safeParse({ recordedOn: addDaysToKey(todayKey(), 1), weightKg: "80" }).success).toBe(false);
    expect(progressEntrySchema.safeParse({ recordedOn: todayKey(), weightKg: "19" }).success).toBe(false);
    expect(progressEntrySchema.safeParse({ recordedOn: todayKey(), bodyFatPct: "81" }).success).toBe(false);
    expect(progressEntrySchema.safeParse({ recordedOn: todayKey(), weightKg: "abc" }).success).toBe(false);
    expect(progressEntrySchema.safeParse({ recordedOn: todayKey(), waistCm: "90", note: "n".repeat(501) }).success).toBe(false);
  });
  it("profil: boş e-posta → null, hedef ≤500", () => {
    expect(memberProfileSchema.parse({ email: "", goals: "" })).toEqual({ email: null, goals: null });
    expect(memberProfileSchema.safeParse({ email: "", goals: "g".repeat(501) }).success).toBe(false);
  });
});

describe("panel şemaları", () => {
  it("blog: slug yalnızca küçük harf-rakam-tire; seo başlığı ≤70", () => {
    const p = { title: "Başlık", excerpt: "Özet", body: "İçerik" };
    expect(postSchema.safeParse(p).success).toBe(true);
    expect(postSchema.safeParse({ ...p, slug: "../etc" }).success).toBe(false);
    expect(postSchema.safeParse({ ...p, slug: "Büyük Harf" }).success).toBe(false);
    expect(postSchema.safeParse({ ...p, seoTitle: "s".repeat(71) }).success).toBe(false);
    expect(postSchema.parse(p).authorName).toBe("Demirezen Gym");
  });
  it("ayarlar: harita yalnızca google embed, sosyal linkler https, hero ≤60", () => {
    const s = { heroTitle: "DEMİREZEN", heroSubtitle: "Alt", address: "Adres", referralRewardText: "Ödül", referralFriendText: "Avantaj" };
    expect(settingsSchema.safeParse(s).success).toBe(true);
    expect(settingsSchema.safeParse({ ...s, heroTitle: "x".repeat(61) }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...s, mapEmbedUrl: "https://evil.com/maps/embed?x" }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...s, mapEmbedUrl: "https://www.google.com/maps/embed?pb=1\"><script>" }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...s, mapEmbedUrl: "https://www.google.com/maps/embed?pb=abc" }).success).toBe(true);
    expect(settingsSchema.safeParse({ ...s, instagramUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...s, instagramUrl: "http://instagram.com/x" }).success).toBe(false);
  });
  it("TL → kuruş", () => {
    expect(tlToKurusField("Fiyat").parse("1.250")).toBe(125000);
    expect(tlToKurusField("Fiyat").parse("1250,50")).toBe(125050);
    expect(tlToKurusField("Fiyat").parse("₺ 900")).toBe(90000);
    expect(tlToKurusField("Fiyat").parse("")).toBeNull();
    expect(tlToKurusField("Fiyat").safeParse("-5").success).toBe(false);
    expect(tlToKurusField("Fiyat").safeParse("abc").success).toBe(false);
  });
});

describe("formDataToObject", () => {
  it("File ve $ACTION alanları atlanır; multi alanlar dizi", () => {
    const fd = new FormData();
    fd.set("a", "1");
    fd.set("$ACTION_ID_x", "y");
    fd.set("f", new Blob(["x"]), "x.txt");
    fd.append("tags", "muscle");
    fd.append("tags", "strength");
    expect(formDataToObject(fd, ["tags"])).toEqual({ tags: ["muscle", "strength"], a: "1" });
  });
});
