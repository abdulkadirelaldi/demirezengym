import { describe, expect, it } from "vitest";
import { formatTrMobile, normalizeTrMobile, waDigits, whatsappLink } from "@/lib/phone";

describe("normalizeTrMobile", () => {
  it.each([
    ["0532 123 45 67", "+905321234567"],
    ["05321234567", "+905321234567"],
    ["5321234567", "+905321234567"],
    ["+90 (532) 123-4567", "+905321234567"],
    ["905321234567", "+905321234567"],
    ["0090 532 123 45 67", "+905321234567"],
    ["+905550000001", "+905550000001"],
  ])("%s → %s", (input, out) => expect(normalizeTrMobile(input)).toBe(out));

  it.each([
    "", "abc", "0212 123 45 67", "+1 532 123 4567", "053212345", "053212345678", "+44 7911 123456", "0532-123-45-67<script>",
  ])("geçersiz: %s", (input) => expect(normalizeTrMobile(input)).toBeNull());

  it("null/undefined ve aşırı uzun girdi", () => {
    expect(normalizeTrMobile(null)).toBeNull();
    expect(normalizeTrMobile(undefined)).toBeNull();
    expect(normalizeTrMobile("5".repeat(50))).toBeNull();
  });
});

describe("biçimlendirme", () => {
  it("formatTrMobile", () => expect(formatTrMobile("+905321234567")).toBe("0532 123 45 67"));
  it("waDigits", () => expect(waDigits("+905321234567")).toBe("905321234567"));
  it("whatsappLink mesajı kodlar", () =>
    expect(whatsappLink("+905321234567", "Merhaba & hoş geldin")).toBe("https://wa.me/905321234567?text=Merhaba%20%26%20ho%C5%9F%20geldin"));
});
