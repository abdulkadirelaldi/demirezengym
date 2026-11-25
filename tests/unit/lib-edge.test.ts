// QA-01: phone, slug, time, membership, referral, file-type — ek sınır ve kötü niyetli girdi testleri.
import { describe, expect, it } from "vitest";
import { detectFileType, isImageType, isVideoType, LIMITS, MB } from "@/lib/file-type";
import { canAttendOn, daysLeft, isFrozenOn, membershipStatusOn } from "@/lib/membership";
import { formatTrMobile, normalizeTrMobile } from "@/lib/phone";
import { generateReferralCode, isReferralCodeShape, REFERRAL_ALPHABET, REFERRAL_CODE_LENGTH } from "@/lib/referral";
import { SLUG_PATTERN, slugify, uniqueSlug } from "@/lib/slug";
import {
  addDaysToKey, diffDays, formatKurus, isDateKey, isTimeKey, istanbulDateKey, istanbulTimeKey, istanbulToUtc, mondayOfKey,
  todayKey, weekdayOfKey,
} from "@/lib/time";

describe("telefon normalizasyonu", () => {
  it.each([
    ["0532-123-45-67", "+905321234567"],
    ["0 532 123 45 67", "+905321234567"],
    ["(0532) 123 45 67", "+905321234567"],
    ["+90 532 123 45 67", "+905321234567"],
    ["+90-532-123-45-67", "+905321234567"],
    ["90 532 123 45 67", "+905321234567"],
    ["0532.123.45.67", "+905321234567"],
    ["  05321234567  ", "+905321234567"],
    ["0505 000 00 00", "+905050000000"],
  ])("%s → %s", (i, o) => expect(normalizeTrMobile(i)).toBe(o));

  it.each([
    ["0212 555 12 34", "İstanbul sabit hat"],
    ["0362 444 55 66", "Samsun sabit hat"],
    ["+90 362 444 55 66", "sabit hat +90"],
    ["444 1 444", "çağrı merkezi"],
    ["0850 123 45 67", "0850"],
    ["0800 123 45 67", "0800"],
    ["0532 123 45 6", "eksik hane"],
    ["+90532123456789", "fazla hane"],
    ["+49 151 1234 5678", "yabancı"],
    ["٠٥٣٢١٢٣٤٥٦٧", "Arapça rakam"],
    ["0532 123 45 67 ext", "harf"],
  ])("reddedilir: %s (%s)", (i) => expect(normalizeTrMobile(i)).toBeNull());

  it("satır sonu/sekme boşluk sayılır; çıktı her zaman temiz E.164", () => {
    expect(normalizeTrMobile("0532\n123\t45 67")).toBe("+905321234567");
  });

  it("format → normalize gidiş-dönüş", () => {
    const e = "+905441112233";
    expect(normalizeTrMobile(formatTrMobile(e))).toBe(e);
  });
});

describe("slug (Türkçe)", () => {
  it.each([
    ["Çılgın Şişman Ğğ Üzüm Ölçü", "cilgin-sisman-gg-uzum-olcu"],
    ["İstanbul'da IŞIK", "istanbul-da-isik"],
    ["Reformer Pilates — Kimler İçin?", "reformer-pilates-kimler-icin"],
    ["   --çok   boşluk--  ", "cok-bosluk"],
    ["Kâğıt Hâlâ", "kagit-hala"],
    ["100% Güç & Kondisyon", "100-guc-ve-kondisyon"],
    ["<script>alert(1)</script>", "script-alert-1-script"],
    ["../../etc/passwd", "etc-passwd"],
  ])("%s → %s", (i, o) => {
    expect(slugify(i)).toBe(o);
    expect(SLUG_PATTERN.test(slugify(i))).toBe(true);
  });

  it("boş / yalnızca sembol → boş; uzunluk sınırı tire ile bitmez", () => {
    expect(slugify("!!!")).toBe("");
    const s = slugify("a".repeat(79) + " bbbb");
    expect(s.length).toBeLessThanOrEqual(80);
    expect(s.endsWith("-")).toBe(false);
  });

  it("uniqueSlug çakışmada -2, -3 ekler; boşsa 'icerik'", async () => {
    const taken = new Set(["kuvvet", "kuvvet-2"]);
    expect(await uniqueSlug("Kuvvet", async (c) => taken.has(c))).toBe("kuvvet-3");
    expect(await uniqueSlug("???", async () => false)).toBe("icerik");
  });
});

describe("zaman (Europe/Istanbul, UTC+3, DST yok)", () => {
  it("yaz ve kış saatinde fark hep +3 (2016'dan beri DST yok)", () => {
    for (const d of ["2026-01-15", "2026-03-29", "2026-06-21", "2026-10-25", "2026-12-31"]) {
      expect(istanbulToUtc(d, "12:00")!.toISOString()).toBe(`${d}T09:00:00.000Z`);
    }
  });

  it("gün sınırları: İstanbul 00:00 = önceki gün 21:00 UTC; 23:59 aynı gün", () => {
    expect(istanbulToUtc("2026-11-25", "00:00")!.toISOString()).toBe("2026-11-24T21:00:00.000Z");
    expect(istanbulDateKey(new Date("2026-11-24T21:00:00.000Z"))).toBe("2026-11-25");
    expect(istanbulDateKey(new Date("2026-11-24T20:59:59.999Z"))).toBe("2026-11-24");
    expect(istanbulTimeKey(new Date("2026-11-24T20:59:00.000Z"))).toBe("23:59");
    expect(todayKey(new Date("2026-12-31T21:30:00Z"))).toBe("2027-01-01");
  });

  it("geçersiz tarih/saat reddedilir", () => {
    for (const [d, t] of [["2026-02-30", "10:00"], ["2026-13-01", "10:00"], ["2026-11-25", "24:00"], ["2026-11-25", "9:00"], ["25.11.2026", "10:00"], ["2026-11-25", "10:60"]]) {
      expect(istanbulToUtc(d, t)).toBeNull();
    }
    expect(isDateKey("2028-02-29")).toBe(true);
    expect(isDateKey("2027-02-29")).toBe(false);
    expect(isTimeKey("23:59")).toBe(true);
    expect(isTimeKey("23:5")).toBe(false);
  });

  it("takvim aritmetiği ay/yıl/artık yıl geçişleri", () => {
    expect(addDaysToKey("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysToKey("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDaysToKey("2026-03-01", -1)).toBe("2026-02-28");
    expect(diffDays("2026-11-25", "2027-11-25")).toBe(365);
    expect(weekdayOfKey("2026-11-25")).toBe(3); // Çarşamba
    expect(weekdayOfKey("2026-11-29")).toBe(7); // Pazar
    expect(mondayOfKey("2026-11-29")).toBe("2026-11-23");
    expect(mondayOfKey("2026-11-23")).toBe("2026-11-23");
  });

  it("para: kuruş → TL, kuruşsuz", () => {
    expect(formatKurus(125000).replace(/\s/g, " ")).toMatch(/1\.250/);
    expect(formatKurus(99)).toMatch(/1/);
  });
});

describe("üyelik: kalan gün ve dondurma", () => {
  const m = (s: string, e: string, ff: string | null = null, fu: string | null = null) => ({ startsOn: s, endsOn: e, frozenFrom: ff, frozenUntil: fu });
  it("bitiş günü dahil aktif, ertesi gün EXPIRED", () => {
    expect(membershipStatusOn(m("2026-11-01", "2026-11-30"), "2026-11-30")).toBe("ACTIVE");
    expect(membershipStatusOn(m("2026-11-01", "2026-11-30"), "2026-12-01")).toBe("EXPIRED");
    expect(canAttendOn([m("2026-11-01", "2026-11-30")], "2026-11-30")).toBe(true);
  });
  it("dondurma aralığı [frozenFrom, frozenUntil) — bitiş hariç", () => {
    const x = m("2026-11-01", "2026-12-31", "2026-12-01", "2026-12-08");
    expect(isFrozenOn(x, "2026-11-30")).toBe(false);
    expect(isFrozenOn(x, "2026-12-01")).toBe(true);
    expect(isFrozenOn(x, "2026-12-07")).toBe(true);
    expect(isFrozenOn(x, "2026-12-08")).toBe(false);
    expect(canAttendOn([x], "2026-12-03")).toBe(false);
  });
  it("henüz başlamamış üyelikle ders alınamaz; çakışan iki üyelikten biri yeter", () => {
    expect(canAttendOn([m("2026-12-01", "2026-12-31")], "2026-11-30")).toBe(false);
    const frozen = m("2026-11-01", "2026-11-30", "2026-11-10", "2026-11-20");
    expect(canAttendOn([frozen, m("2026-11-15", "2026-12-15")], "2026-11-16")).toBe(true);
  });
  it("kalan gün yıl geçişinde doğru", () => {
    expect(daysLeft(m("2026-12-01", "2027-01-05"), "2026-12-30")).toBe(6);
  });
});

describe("davet kodu üretimi", () => {
  it("alfabe karışan karakter içermez ve tekrarsız", () => {
    expect(REFERRAL_ALPHABET).not.toMatch(/[01ILO]/);
    expect(new Set(REFERRAL_ALPHABET).size).toBe(REFERRAL_ALPHABET.length);
    expect(REFERRAL_ALPHABET).toMatch(/^[A-Z2-9]+$/);
  });
  it("10 000 kodda düşük çakışma ve tüm karakterler kullanılıyor (rastgelelik)", () => {
    const codes = Array.from({ length: 10_000 }, () => generateReferralCode());
    // 31^6 ≈ 887M uzay → 10k kodda beklenen çakışma ≈ 0,06
    expect(new Set(codes).size).toBeGreaterThanOrEqual(9_998);
    const chars = new Set(codes.join(""));
    expect(chars.size).toBe(REFERRAL_ALPHABET.length);
    for (const c of codes.slice(0, 500)) {
      expect(c).toHaveLength(REFERRAL_CODE_LENGTH);
      expect(isReferralCodeShape(c)).toBe(true);
    }
  });
  it("biçim kontrolü: küçük harf, karışan karakter, uzunluk, enjeksiyon reddedilir", () => {
    expect(isReferralCodeShape("DEMRZN")).toBe(true);
    expect(isReferralCodeShape("ABCDEFG")).toBe(true);
    for (const bad of ["demrzn", "ABCDE", "ABCDEFGHJ", "ABC0EF", "ABCIEF", "ABC-EF", "ABC EF", "' OR 1=1", ""]) {
      expect(isReferralCodeShape(bad)).toBe(false);
    }
  });
});

describe("dosya türü (sihirli baytlar)", () => {
  const pad = (b: number[] | string, len = 64) => {
    const arr = typeof b === "string" ? Array.from(b, (c) => c.charCodeAt(0)) : b;
    return new Uint8Array([...arr, ...new Array(Math.max(0, len - arr.length)).fill(0)]);
  };
  it.each([
    ["SVG BOM'lu", "﻿<svg"],
    ["SVG xml prolog", '<?xml version="1.0"?><svg'],
    ["HTML", "<html><script>alert(1)</script>"],
    ["boşluklu HTML", "   <!DOCTYPE html>"],
    ["JS", "alert(document.cookie)//"],
    ["ZIP/DOCX", "PK\u0003\u0004"],
    ["ELF", "\u007fELF"],
    ["BMP", "BM6\u0000\u0000"],
    ["TIFF", "II*\u0000"],
    ["RIFF ama WAV", "RIFF\u0000\u0000\u0000\u0000WAVEfmt "],
    ["ftyp ama 3gp", "\u0000\u0000\u0000\u0014ftyp3gp5"],
    ["ftyp ama crx (Canon RAW)", "\u0000\u0000\u0000\u0018ftypcrx "],
  ])("reddedilir: %s", (_n, s) => expect(detectFileType(pad(s))).toBeNull());

  it("JPEG başlıklı ama sonunda HTML olan polyglot JPEG kabul edilir (sharp yeniden kodlar)", () => {
    expect(detectFileType(pad([0xff, 0xd8, 0xff, 0xe1, ...Array.from("<html>", (c) => c.charCodeAt(0))]))).toBe("jpeg");
  });
  it("11 bayttan kısa her şey reddedilir", () => {
    expect(detectFileType(new Uint8Array([0xff, 0xd8, 0xff, 0, 0, 0, 0, 0, 0, 0, 0]))).toBeNull();
  });
  it("tür grupları ve sınırlar", () => {
    expect(isImageType("heic")).toBe(true);
    expect(isImageType("mp4")).toBe(false);
    expect(isVideoType("webm")).toBe(true);
    expect(isVideoType(null)).toBe(false);
    expect(LIMITS).toEqual({ panelImage: 10 * MB, panelVideo: 100 * MB, memberPhoto: 8 * MB });
  });
});
