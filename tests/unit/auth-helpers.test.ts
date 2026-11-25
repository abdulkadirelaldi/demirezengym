import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/auth/redirect";
import { generateRecoveryCodes, generateTotpCode, generateTotpSecret, hashRecoveryCode, matchTotpStep } from "@/lib/auth/totp";
import { isCommonPassword, memberPasswordProblem } from "@/lib/passwords";
import { generateReferralCode, isReferralCodeShape, REFERRAL_ALPHABET } from "@/lib/referral";
import { slugify } from "@/lib/slug";

describe("safeNextPath (open redirect)", () => {
  it.each([
    ["/panel/uyeler", "/panel", "/panel/uyeler"],
    ["/uye/dersler?x=1", "/uye", "/uye/dersler?x=1"],
    ["//evil.com", "/panel", "/panel"],
    ["https://evil.com/panel", "/panel", "/panel"],
    ["/panel\\..\\x", "/panel", "/panel"],
    ["/panelx", "/panel", "/panel"],
    ["/panel/giris", "/panel", "/panel"],
    ["/uye/giris?next=/uye", "/uye", "/uye"],
    ["/panel/a\nb", "/panel", "/panel"],
    ["/panel", "/uye", "/uye"],
  ] as const)("%s (%s) → %s", (next, base, out) => expect(safeNextPath(next, base)).toBe(out));
});

describe("TOTP", () => {
  it("geçerli kod adımı döner, eski kod reddedilir", () => {
    const secret = generateTotpSecret();
    const now = Date.UTC(2026, 10, 25, 12, 0, 0);
    const code = generateTotpCode(secret, now);
    expect(matchTotpStep(secret, code, now)).toBe(Math.floor(now / 30000));
    expect(matchTotpStep(secret, code, now + 5 * 60_000)).toBeNull();
    expect(matchTotpStep(secret, "12a456", now)).toBeNull();
  });
  it("kurtarma kodları: 8 adet, benzersiz, normalize hash", () => {
    const codes = generateRecoveryCodes();
    expect(codes).toHaveLength(8);
    expect(new Set(codes).size).toBe(8);
    expect(codes[0]).toMatch(/^[a-z2-9]{5}-[a-z2-9]{5}$/);
    expect(hashRecoveryCode(codes[0].toUpperCase().replace("-", " "))).toBe(hashRecoveryCode(codes[0]));
  });
});

describe("şifre kuralları", () => {
  it("yaygın şifreler", () => {
    expect(isCommonPassword("12345678")).toBe(true);
    expect(isCommonPassword("Galatasaray")).toBe(true);
    expect(isCommonPassword("aaaaaaaaa")).toBe(true);
    expect(isCommonPassword("Kırmızı-Halter-42")).toBe(false);
  });
  it("uzunluk", () => {
    expect(memberPasswordProblem("kisa1")).toMatch(/en az 8/);
    expect(memberPasswordProblem("Uygun-bir-sifre-9")).toBeNull();
  });
});

describe("davet kodu ve slug", () => {
  it("davet kodu karışan karakter içermez", () => {
    for (let i = 0; i < 200; i++) {
      const c = generateReferralCode();
      expect(isReferralCodeShape(c)).toBe(true);
      expect(c).not.toMatch(/[0O1IL]/);
    }
    expect(REFERRAL_ALPHABET).not.toMatch(/[0O1IL]/);
  });
  it("Türkçe slug", () => {
    expect(slugify("Vücut Geliştirme & Müsabaka Hazırlığı")).toBe("vucut-gelistirme-ve-musabaka-hazirligi");
    expect(slugify("İLK 4 HAFTA: Şimdi Başla!")).toBe("ilk-4-hafta-simdi-basla");
  });
});
