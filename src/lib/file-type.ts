// Sihirli bayt (magic bytes) ile dosya türü tespiti — saf fonksiyon, uzantıya/Content-Type'a güvenmez.
// İzinli türler: JPEG, PNG, WebP, HEIC (görsel) ve MP4, WebM (video). SVG ve diğer her şey reddedilir.

export type DetectedType = "jpeg" | "png" | "webp" | "heic" | "mp4" | "webm";

export const IMAGE_TYPES: readonly DetectedType[] = ["jpeg", "png", "webp", "heic"];
export const VIDEO_TYPES: readonly DetectedType[] = ["mp4", "webm"];

export const MIME_OF: Record<DetectedType, string> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  mp4: "video/mp4",
  webm: "video/webm",
};

const ascii = (b: Uint8Array, start: number, len: number) =>
  String.fromCharCode(...Array.from(b.subarray(start, start + len)));

const HEIC_BRANDS = new Set(["heic", "heix", "heim", "heis", "hevc", "hevx", "mif1", "msf1"]);
const MP4_BRANDS = new Set([
  "isom", "iso2", "iso3", "iso4", "iso5", "iso6", "mp41", "mp42", "avc1", "dash", "M4V ", "MSNV", "mmp4",
]);

/** En az ilk 64 bayt verilmelidir. Tanınmazsa null. */
export function detectFileType(bytes: Uint8Array): DetectedType | null {
  if (bytes.length < 12) return null;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) return "png";
  // WebP: "RIFF" .... "WEBP"
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") return "webp";
  // ISO BMFF (HEIC / MP4): [boyut:4]["ftyp"][ana marka:4]
  if (ascii(bytes, 4, 4) === "ftyp") {
    const major = ascii(bytes, 8, 4);
    if (HEIC_BRANDS.has(major)) return "heic";
    if (MP4_BRANDS.has(major)) return "mp4";
    // Ana marka tanınmıyorsa uyumlu markalara bak (kutu boyutu içinde, en fazla 64 bayt)
    const boxSize = (bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3];
    const end = Math.min(boxSize > 0 ? boxSize : 0, bytes.length, 64);
    const compat: string[] = [];
    for (let i = 16; i + 4 <= end; i += 4) compat.push(ascii(bytes, i, 4));
    if (compat.includes("avif") || major === "avif" || major === "qt  ") return null;
    if (compat.some((c) => HEIC_BRANDS.has(c))) return "heic";
    if (compat.some((c) => MP4_BRANDS.has(c))) return "mp4";
    return null;
  }
  // WebM (Matroska EBML): 1A 45 DF A3 + DocType "webm"
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    const head = ascii(bytes, 0, Math.min(bytes.length, 64));
    return head.includes("webm") ? "webm" : null;
  }
  return null;
}

export function isImageType(t: DetectedType | null): t is "jpeg" | "png" | "webp" | "heic" {
  return t !== null && IMAGE_TYPES.includes(t);
}

export function isVideoType(t: DetectedType | null): t is "mp4" | "webm" {
  return t !== null && VIDEO_TYPES.includes(t);
}

export const MB = 1024 * 1024;
export const LIMITS = {
  panelImage: 10 * MB,
  panelVideo: 100 * MB,
  memberPhoto: 8 * MB,
} as const;
