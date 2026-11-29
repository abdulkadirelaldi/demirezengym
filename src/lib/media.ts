import "server-only";
import { createWriteStream } from "node:fs";
import { mkdir, open, rename, rm, stat, unlink } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { randomFileId } from "@/lib/crypto";
import { getEnv } from "@/lib/env";
import { detectFileType, isImageType, isVideoType, LIMITS, MIME_OF, type DetectedType } from "@/lib/file-type";

// Diskte yerleşim:  UPLOAD_DIR/public/YYYY/MM/<id>_<genişlik>.webp | <id>.mp4|webm   (herkese açık, /media/…)
//                   UPLOAD_DIR/private/YYYY/MM/<id>.webp                              (üye fotoğrafları)
//                   UPLOAD_DIR/tmp/<id>                                               (yükleme ara dosyası)
// Dosya adları SUNUCUDA üretilir; kullanıcıdan gelen ad yalnızca `originalName` olarak (görüntüleme) saklanır.

export type Scope = "public" | "private";

export const IMAGE_WIDTHS = [640, 1280, 1920] as const;

// ───────────── Bellek koruması (decompression bomb / eşzamanlı yük) ─────────────
// Uygulama konteyneri 384 MB; paylaşımlı VPS. libvips tek iş parçacığı, önbelleksiz;
// aynı anda yalnızca BİR görsel işlenir, kuyruk sınırlıdır ve beklemenin zaman aşımı vardır.
sharp.concurrency(1);
sharp.cache(false);

/** En fazla 40 megapiksel (ör. 8000×5000). Küçük dosyalı dev boyutlu görseller (bomba) reddedilir. */
export const MAX_INPUT_PIXELS = 40_000_000;
const QUEUE_LIMIT = 4;
const QUEUE_TIMEOUT_MS = 30_000;

let busy = false;
const waiters: { resolve: () => void; timer: NodeJS.Timeout }[] = [];

/** Tek slotlu semafor: iş bitince sıradakine geçer. Kuyruk doluysa veya bekleme uzarsa 503. */
export async function withImageSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (busy) {
    if (waiters.length >= QUEUE_LIMIT) throw new MediaError("Sunucu şu an yoğun. Lütfen birkaç saniye sonra tekrar deneyin.", 503);
    await new Promise<void>((resolve, reject) => {
      const entry = {
        resolve,
        timer: setTimeout(() => {
          const i = waiters.indexOf(entry);
          if (i >= 0) waiters.splice(i, 1);
          reject(new MediaError("Sunucu şu an yoğun. Lütfen birkaç saniye sonra tekrar deneyin.", 503));
        }, QUEUE_TIMEOUT_MS),
      };
      waiters.push(entry);
    });
  }
  busy = true;
  try {
    return await fn();
  } finally {
    const next = waiters.shift();
    if (next) {
      clearTimeout(next.timer);
      next.resolve(); // slot doğrudan sıradakine devredilir (busy true kalır)
    } else {
      busy = false;
    }
  }
}

type ImageMeta = Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;

/** Önce yalnızca başlığı okur; piksel sayısı sınırı aşıyorsa Türkçe hata ile reddeder. */
async function assertPixelLimit(input: Buffer | string): Promise<ImageMeta> {
  let meta: ImageMeta;
  try {
    meta = await sharp(input, { limitInputPixels: false }).metadata();
  } catch {
    throw new MediaError("Görsel okunamadı. iPhone'dan yüklüyorsan fotoğrafı JPEG olarak paylaşmayı dene.");
  }
  if (!meta.width || !meta.height) throw new MediaError("Görsel boyutları okunamadı.");
  if (meta.width * meta.height > MAX_INPUT_PIXELS) {
    throw new MediaError("Görsel çözünürlüğü çok yüksek (en fazla 40 megapiksel). Lütfen küçültüp tekrar yükleyin.", 413);
  }
  return meta;
}

/** Herkese açık anahtar biçimi — /media/[...key] route'u yalnızca bunu kabul eder. */
export const PUBLIC_KEY_RE = /^\d{4}\/\d{2}\/[a-f0-9]{32}(?:_\d{3,4})?\.(?:webp|mp4|webm)$/;
export const PRIVATE_KEY_RE = /^\d{4}\/\d{2}\/[a-f0-9]{32}\.webp$/;

export class MediaError extends Error {
  constructor(public userMessage: string, public status = 400) {
    super(userMessage);
    this.name = "MediaError";
  }
}

export function uploadRoot(): string {
  return path.resolve(getEnv().UPLOAD_DIR);
}

function scopeDir(scope: Scope | "tmp"): string {
  return path.join(uploadRoot(), scope);
}

/** Anahtar → mutlak yol. Biçim dışı veya kök dışına çıkan anahtarlar için null (yol geçişi engeli). */
export function resolveStorageKey(scope: Scope, key: string): string | null {
  const re = scope === "public" ? PUBLIC_KEY_RE : PRIVATE_KEY_RE;
  if (typeof key !== "string" || !re.test(key)) return null;
  const base = scopeDir(scope);
  const full = path.resolve(base, key);
  if (!full.startsWith(base + path.sep)) return null;
  return full;
}

function datedPrefix(now = new Date()): string {
  return `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

async function ensureDir(file: string) {
  await mkdir(path.dirname(file), { recursive: true });
}

export const CONTENT_TYPE_BY_EXT: Record<string, string> = {
  webp: "image/webp",
  mp4: "video/mp4",
  webm: "video/webm",
};

// ───────────── Yükleme ara dosyası (stream) ─────────────

/**
 * İstek gövdesini belleğe almadan diske yazar; `maxBytes` aşılırsa yazmayı keser, dosyayı siler
 * ve 413 MediaError fırlatır. Dönüş: geçici dosya yolu ve boyut.
 */
export async function streamToTempFile(body: ReadableStream<Uint8Array>, maxBytes: number): Promise<{ tmpPath: string; size: number }> {
  const tmpPath = path.join(scopeDir("tmp"), randomFileId());
  await ensureDir(tmpPath);
  const out = createWriteStream(tmpPath, { flags: "wx", mode: 0o640 });
  let size = 0;
  const reader = body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new MediaError(`Dosya çok büyük (en fazla ${Math.round(maxBytes / 1024 / 1024)} MB).`, 413);
      }
      if (!out.write(value)) await new Promise<void>((r) => out.once("drain", () => r()));
    }
    await new Promise<void>((resolve, reject) => out.end((err?: Error | null) => (err ? reject(err) : resolve())));
    return { tmpPath, size };
  } catch (err) {
    // Akış dosyayı tembel açar: kapanmasını bekle, sonra sil (yoksa silme sonrası boş dosya kalabilir).
    if (!out.closed) {
      await new Promise<void>((resolve) => {
        out.once("close", () => resolve());
        out.destroy();
      });
    }
    await rm(tmpPath, { force: true });
    throw err;
  }
}

async function readHead(file: string, n = 64): Promise<Uint8Array> {
  const fh = await open(file, "r");
  try {
    const buf = Buffer.alloc(n);
    const { bytesRead } = await fh.read(buf, 0, n, 0);
    return new Uint8Array(buf.subarray(0, bytesRead));
  } finally {
    await fh.close();
  }
}

// ───────────── Görsel işleme ─────────────

export type ProcessedImage = {
  storageKey: string; // en büyük varyant
  variants: Record<string, string>;
  width: number;
  height: number;
  sizeBytes: number; // en büyük varyantın boyutu
};

/**
 * Görseli sharp ile yeniden kodlar: EXIF yönüne göre döndürür, TÜM meta veriyi (EXIF/GPS) siler,
 * 640/1280/1920 genişliklerinde (orijinalden büyük olmayan) WebP varyantları üretir.
 */
export async function processPublicImage(input: Buffer | string): Promise<ProcessedImage> {
  return withImageSlot(() => processPublicImageInner(input));
}

async function processPublicImageInner(input: Buffer | string): Promise<ProcessedImage> {
  const meta = await assertPixelLimit(input);
  const rotated = (meta.orientation ?? 1) >= 5;
  const srcWidth = rotated ? meta.height : meta.width;
  const widths: number[] = IMAGE_WIDTHS.filter((w) => w <= srcWidth);
  // Kaynak, standart genişliklerin arasına düşüyorsa (ör. 1152 veya 1440 px) en büyük varyant olarak
  // orijinal genişliği de üret; aksi halde 1440'lık görsel 1280'e, 1152'lik portre 640'a düşer (retina'da bulanık).
  const top = Math.min(srcWidth, IMAGE_WIDTHS[IMAGE_WIDTHS.length - 1]);
  if (!widths.length || top - widths[widths.length - 1] >= 64) widths.push(Math.max(1, top));

  const id = randomFileId();
  const prefix = datedPrefix();
  const variants: Record<string, string> = {};
  let largest = { key: "", width: 0, height: 0, size: 0 };
  const written: string[] = [];
  try {
    for (const w of widths) {
      const key = `${prefix}/${id}_${w}.webp`;
      const file = resolveStorageKey("public", key);
      if (!file) throw new MediaError("Geçersiz dosya anahtarı.", 500);
      await ensureDir(file);
      const info = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
        .rotate()
        .resize({ width: w, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toFile(file);
      written.push(file);
      variants[String(w)] = key;
      if (info.width >= largest.width) largest = { key, width: info.width, height: info.height, size: info.size };
    }
  } catch (err) {
    await Promise.all(written.map((f) => rm(f, { force: true })));
    if (err instanceof MediaError) throw err;
    throw new MediaError("Görsel işlenemedi. Farklı bir dosya deneyin.");
  }
  return { storageKey: largest.key, variants, width: largest.width, height: largest.height, sizeBytes: largest.size };
}

export type StoredUpload =
  | ({ kind: "IMAGE"; mimeType: "image/webp" } & ProcessedImage)
  | { kind: "VIDEO"; mimeType: string; storageKey: string; sizeBytes: number; detected: DetectedType };

/**
 * Panel yüklemesi: geçici dosyanın türünü sihirli baytlardan belirler, sınırları uygular,
 * görselleri yeniden kodlar, videoları yerine taşır. Geçici dosya her durumda silinir.
 */
export async function storePanelUpload(tmpPath: string, size: number): Promise<StoredUpload> {
  try {
    const type = detectFileType(await readHead(tmpPath));
    if (isImageType(type)) {
      if (size > LIMITS.panelImage) throw new MediaError("Görsel en fazla 10 MB olabilir.", 413);
      const img = await processPublicImage(tmpPath);
      return { kind: "IMAGE", mimeType: "image/webp", ...img };
    }
    if (isVideoType(type)) {
      if (size > LIMITS.panelVideo) throw new MediaError("Video en fazla 100 MB olabilir.", 413);
      const key = `${datedPrefix()}/${randomFileId()}.${type}`;
      const file = resolveStorageKey("public", key);
      if (!file) throw new MediaError("Geçersiz dosya anahtarı.", 500);
      await ensureDir(file);
      await rename(tmpPath, file);
      return { kind: "VIDEO", mimeType: MIME_OF[type], storageKey: key, sizeBytes: size, detected: type };
    }
    throw new MediaError("Desteklenmeyen dosya türü. İzinli: JPEG, PNG, WebP, HEIC, MP4, WebM.", 415);
  } finally {
    await rm(tmpPath, { force: true });
  }
}

/** Üye ilerleme fotoğrafı (ÖZEL): ≤ 8 MB, tek 1280px WebP, meta veri silinir. */
export async function storePrivatePhoto(file: File): Promise<{ storageKey: string; sizeBytes: number; mimeType: string }> {
  if (file.size > LIMITS.memberPhoto) throw new MediaError("Fotoğraf en fazla 8 MB olabilir.", 413);
  const buf = Buffer.from(await file.arrayBuffer());
  const type = detectFileType(new Uint8Array(buf.subarray(0, 64)));
  if (!isImageType(type)) throw new MediaError("Yalnızca JPG, PNG, WebP veya HEIC fotoğraf yüklenebilir.", 415);
  return withImageSlot(async () => {
  await assertPixelLimit(buf);
  const key = `${datedPrefix()}/${randomFileId()}.webp`;
  const out = resolveStorageKey("private", key);
  if (!out) throw new MediaError("Geçersiz dosya anahtarı.", 500);
  await ensureDir(out);
  try {
    const info = await sharp(buf, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78 })
      .toFile(out);
    return { storageKey: key, sizeBytes: info.size, mimeType: "image/webp" };
  } catch {
    await rm(out, { force: true });
    throw new MediaError("Fotoğraf işlenemedi. iPhone'dan yüklüyorsan fotoğrafı JPEG olarak paylaşmayı dene.");
  }
  });
}

// ───────────── Silme ─────────────

export async function deletePublicFiles(keys: (string | null | undefined)[]): Promise<void> {
  await Promise.all(
    [...new Set(keys.filter((k): k is string => Boolean(k)))].map(async (k) => {
      const f = resolveStorageKey("public", k);
      if (f) await unlink(f).catch(() => {});
    }),
  );
}

export async function deletePrivateFiles(keys: (string | null | undefined)[]): Promise<void> {
  await Promise.all(
    [...new Set(keys.filter((k): k is string => Boolean(k)))].map(async (k) => {
      const f = resolveStorageKey("private", k);
      if (f) await unlink(f).catch(() => {});
    }),
  );
}

/** Media kaydının tüm dosyaları (ana + varyantlar). */
export function mediaFileKeys(m: { storageKey: string; variants: unknown }): string[] {
  const v = m.variants && typeof m.variants === "object" ? Object.values(m.variants as Record<string, unknown>) : [];
  return [m.storageKey, ...v.filter((x): x is string => typeof x === "string")];
}

export async function fileStat(file: string) {
  try {
    const s = await stat(file);
    return s.isFile() ? s : null;
  } catch {
    return null;
  }
}
