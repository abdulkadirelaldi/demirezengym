import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { getEnv } from "@/lib/env";

// AES-256-GCM ile alan şifreleme (ör. TOTP sırrı). Biçim: "v1:" + base64(iv[12] | tag[16] | şifreli).
// Doğrulama etiketi sayesinde değiştirilmiş veri çözülmez (hata fırlatır).

const VERSION = "v1";

function keyFromHex(hex: string): Buffer {
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) throw new Error("Şifreleme anahtarı 32 bayt hex olmalı");
  return Buffer.from(hex, "hex");
}

export function getTotpKey(): Buffer {
  const hex = getEnv().TOTP_ENC_KEY;
  if (!hex) throw new Error("TOTP_ENC_KEY tanımlı değil");
  return keyFromHex(hex);
}

export function isTotpKeyConfigured(): boolean {
  return Boolean(getEnv().TOTP_ENC_KEY);
}

export function encryptField(plain: string, key: Buffer | string, aad = ""): string {
  const k = typeof key === "string" ? keyFromHex(key) : key;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", k, iv);
  if (aad) cipher.setAAD(Buffer.from(aad));
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${VERSION}:${Buffer.concat([iv, tag, ct]).toString("base64")}`;
}

export function decryptField(payload: string, key: Buffer | string, aad = ""): string {
  const k = typeof key === "string" ? keyFromHex(key) : key;
  const [version, data] = payload.split(":", 2);
  if (version !== VERSION || !data) throw new Error("Desteklenmeyen şifreli veri biçimi");
  const buf = Buffer.from(data, "base64");
  if (buf.length < 12 + 16 + 1) throw new Error("Şifreli veri bozuk");
  const decipher = createDecipheriv("aes-256-gcm", k, buf.subarray(0, 12));
  if (aad) decipher.setAAD(Buffer.from(aad));
  decipher.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]).toString("utf8");
}

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** 32 bayt rastgele token (base64url). İstemciye ham hali, DB'ye yalnızca SHA-256 özeti gider. */
export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

/** Sunucuda üretilen dosya/kayıt adı: 32 haneli küçük harf hex. */
export function randomFileId(): string {
  return randomBytes(16).toString("hex");
}

/** Sabit zamanlı string karşılaştırma. */
export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}
