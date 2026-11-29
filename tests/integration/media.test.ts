import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnvCache } from "@/lib/env";
import { MediaError, resolveStorageKey, storePanelUpload, streamToTempFile } from "@/lib/media";

let dir = "";
const prev = process.env.UPLOAD_DIR;

beforeAll(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "dg-media-"));
  process.env.UPLOAD_DIR = dir;
  resetEnvCache();
});
afterAll(async () => {
  process.env.UPLOAD_DIR = prev;
  resetEnvCache();
  await rm(dir, { recursive: true, force: true });
});

const streamOf = (buf: Buffer) => new ReadableStream<Uint8Array>({ start(c) { c.enqueue(new Uint8Array(buf)); c.close(); } });

describe("yol güvenliği", () => {
  it.each(["../etc/passwd", "2026/11/../../x.webp", "/abs.webp", "2026/11/abc.svg", "2026/11/" + "a".repeat(32) + ".php", ""])("reddeder: %s", (k) => {
    expect(resolveStorageKey("public", k)).toBeNull();
  });
  it("geçerli anahtar kök içinde", () => {
    const k = `2026/11/${"a".repeat(32)}_640.webp`;
    expect(resolveStorageKey("public", k)).toBe(path.join(dir, "public", k));
    expect(resolveStorageKey("private", k)).toBeNull(); // özel anahtar biçimi farklı
  });
});

describe("görsel işleme", () => {
  it.each([
    [1152, ["640", "1152"]], // portre: 640'a düşmemeli
    [1440, ["640", "1280", "1440"]], // Instagram tam boy: 1280'de kalmamalı
    [1300, ["640", "1280"]], // 64 px'ten küçük fark için ek varyant yok
    [500, ["500"]], // en küçük standarttan küçük: orijinal genişlik
    [3000, ["640", "1280", "1920"]], // büyük görsel en fazla 1920
  ])("%i px genişlik → varyantlar %j (şeffaflık korunur)", async (width, expected) => {
    const png = await sharp({ create: { width, height: 400, channels: 4, background: { r: 224, g: 30, b: 34, alpha: 0 } } }).png().toBuffer();
    const { tmpPath, size } = await streamToTempFile(streamOf(png), 10 * 1024 * 1024);
    const out = await storePanelUpload(tmpPath, size);
    if (out.kind !== "IMAGE") throw new Error("görsel bekleniyordu");
    expect(Object.keys(out.variants).sort((a, b) => Number(a) - Number(b))).toEqual(expected);
    expect(out.width).toBe(Number(expected[expected.length - 1]));
    const meta = await sharp(resolveStorageKey("public", out.storageKey)!).metadata();
    expect(meta.hasAlpha).toBe(true);
  });

  it("JPEG → WebP varyantları, EXIF/GPS silinir", async () => {
    const jpeg = await sharp({ create: { width: 2000, height: 1000, channels: 3, background: "#e01e22" } })
      .withMetadata({ exif: { IFD0: { Copyright: "gizli", Artist: "test" } } })
      .jpeg()
      .toBuffer();
    const { tmpPath, size } = await streamToTempFile(streamOf(jpeg), 10 * 1024 * 1024);
    const out = await storePanelUpload(tmpPath, size);
    expect(out.kind).toBe("IMAGE");
    if (out.kind !== "IMAGE") return;
    expect(Object.keys(out.variants).sort()).toEqual(["1280", "1920", "640"]);
    expect(out.width).toBe(1920);
    const meta = await sharp(resolveStorageKey("public", out.storageKey)!).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
    // geçici dosya silindi
    expect(await readdir(path.join(dir, "tmp"))).toHaveLength(0);
  });

  it("SVG ve sahte uzantılı dosyalar reddedilir", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'.padEnd(80, " "));
    const { tmpPath, size } = await streamToTempFile(streamOf(svg), 1024 * 1024);
    await expect(storePanelUpload(tmpPath, size)).rejects.toBeInstanceOf(MediaError);
  });

  it("boyut sınırı aşılınca akış kesilir (413)", async () => {
    const big = Buffer.alloc(2048, 1);
    await expect(streamToTempFile(streamOf(big), 1024)).rejects.toMatchObject({ status: 413 });
    const tmp = await readdir(path.join(dir, "tmp")).catch(() => []);
    expect(tmp).toHaveLength(0);
  });

  it("MP4 imzalı dosya video olarak yerine taşınır", async () => {
    const head = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.from([0, 0, 2, 0]), Buffer.from("isomiso2"), Buffer.alloc(200)]);
    const { tmpPath, size } = await streamToTempFile(streamOf(head), 1024 * 1024);
    const out = await storePanelUpload(tmpPath, size);
    expect(out).toMatchObject({ kind: "VIDEO", mimeType: "video/mp4" });
    expect(out.storageKey).toMatch(/\.mp4$/);
    void writeFile;
  });
});
