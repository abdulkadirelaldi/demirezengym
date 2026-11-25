// Ortam değişkenlerinin zod ile doğrulanması (Yaren Yılmaz kalıbı).
// Tembel (lazy) doğrulanır: modül import edildiğinde değil, ilk kullanımda.
// Not: "server-only" import edilmez; seed, betikler ve testler de bu modülü kullanır.
import { z } from "zod";

const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL tanımlı olmalı"),
  APP_URL: z.preprocess(emptyToUndefined, z.url().default("http://localhost:3000")),
  /** Ham IP yerine tuzlu SHA-256 saklamak için. Üretimde zorunlu (en az 32 karakter). */
  IP_HASH_SALT: z.preprocess(emptyToUndefined, z.string().min(32).optional()),
  /** 2FA TOTP sırlarını şifrelemek için AES-256 anahtarı: 32 bayt hex (openssl rand -hex 32). */
  TOTP_ENC_KEY: z.preprocess(
    emptyToUndefined,
    z.string().regex(/^[0-9a-fA-F]{64}$/, "TOTP_ENC_KEY 64 haneli hex olmalı").optional(),
  ),
  /** Yüklemelerin kök dizini; altında public/ ve private/ ayrı tutulur. */
  UPLOAD_DIR: z.preprocess(emptyToUndefined, z.string().default("./uploads")),
  RESEND_API_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
  EMAIL_FROM: z.preprocess(emptyToUndefined, z.string().optional()),
  /** SMTP (öncelikli gönderici). SMTP_HOST tanımlıysa Resend yerine SMTP kullanılır. */
  SMTP_HOST: z.preprocess(emptyToUndefined, z.string().optional()),
  SMTP_PORT: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(65535).default(587)),
  SMTP_USER: z.preprocess(emptyToUndefined, z.string().optional()),
  SMTP_PASS: z.preprocess(emptyToUndefined, z.string().optional()),
  /** "true" → 465 gibi doğrudan TLS; aksi halde STARTTLS zorunlu (requireTLS). */
  SMTP_SECURE: z.preprocess(
    (v) => (typeof v === "string" ? ["true", "1", "yes"].includes(v.trim().toLowerCase()) : (v ?? false)),
    z.boolean(),
  ),
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

export function getEnv(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Geçersiz ortam değişkenleri: ${issues}`);
  }
  cached = parsed.data;
  return cached;
}

/** Yalnızca testler için: önbelleklenmiş ortamı sıfırlar. */
export function resetEnvCache(): void {
  cached = null;
}

export const isProduction = () => process.env.NODE_ENV === "production";

/** APP_URL'e göre mutlak adres (e-posta ve paylaşım linkleri için). */
export function absoluteUrl(path: string): string {
  return new URL(path, getEnv().APP_URL).toString();
}
