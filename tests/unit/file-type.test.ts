import { describe, expect, it } from "vitest";
import { detectFileType } from "@/lib/file-type";

const bytes = (...parts: (number[] | string)[]) => {
  const out: number[] = [];
  for (const p of parts) out.push(...(typeof p === "string" ? Array.from(p, (c) => c.charCodeAt(0)) : p));
  while (out.length < 64) out.push(0);
  return new Uint8Array(out);
};
const box = (brand: string, compat: string[] = []) => {
  const size = 16 + compat.length * 4;
  return bytes([0, 0, 0, size], "ftyp", brand, [0, 0, 0, 0], ...compat);
};

describe("detectFileType", () => {
  it("JPEG / PNG / WebP", () => {
    expect(detectFileType(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpeg");
    expect(detectFileType(bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("png");
    expect(detectFileType(bytes("RIFF", [1, 2, 3, 4], "WEBPVP8 "))).toBe("webp");
  });
  it("HEIC ve MP4 (ISO BMFF)", () => {
    expect(detectFileType(box("heic", ["mif1", "heic"]))).toBe("heic");
    expect(detectFileType(box("isom", ["isom", "iso2", "mp41"]))).toBe("mp4");
    expect(detectFileType(box("XXXX", ["mp42"]))).toBe("mp4");
  });
  it("WebM", () => {
    expect(detectFileType(bytes([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81], "B\u0082webm"))).toBe("webm");
  });
  it("reddedilenler: SVG, HTML, PDF, AVIF, QuickTime, Matroska, GIF, boş", () => {
    expect(detectFileType(bytes("<svg xmlns='http://www.w3.org/2000/svg'>"))).toBeNull();
    expect(detectFileType(bytes("<!doctype html><html>"))).toBeNull();
    expect(detectFileType(bytes("%PDF-1.7"))).toBeNull();
    expect(detectFileType(box("avif", ["avif", "mif1"]))).toBeNull();
    expect(detectFileType(box("qt  "))).toBeNull();
    expect(detectFileType(bytes([0x1a, 0x45, 0xdf, 0xa3], "matroska"))).toBeNull();
    expect(detectFileType(bytes("GIF89a"))).toBeNull();
    expect(detectFileType(new Uint8Array(4))).toBeNull();
  });
  it("uzantı/ad değil içerik belirleyici: JPEG imzalı 'resim.svg' yine jpeg", () => {
    expect(detectFileType(bytes([0xff, 0xd8, 0xff, 0xdb]))).toBe("jpeg");
  });
});
