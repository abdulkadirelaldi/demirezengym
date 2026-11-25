// E2E yardımcıları — test veritabanına (demirezen_test) doğrudan pg ile erişir; işaretli kayıtları temizler.
import { createCipheriv, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import { expect, type Browser, type Page } from "@playwright/test";
import bcrypt from "bcryptjs";
import { Secret, TOTP } from "otpauth";
import pg from "pg";
import { loadDotEnv, testDatabaseUrl } from "../setup/test-db";

loadDotEnv();

/** Testlerin oluşturduğu kayıtların işaretleri */
export const MARK = { name: "E2E", phonePrefix: "+90553", slugPrefix: "e2e-", emailDomain: "e2e.example.com" } as const;

/** Test DB'deki OWNER yöneticinin 2FA sırrı (global-setup yazar; yalnızca test DB). */
export const OWNER_TOTP_SECRET = "KRSXG5CTMVRXEZLUKRSXG5CTMVRXEZLU";
export const STAFF = { email: `staff@${MARK.emailDomain}`, password: "E2e-Staff-Sifre-2026", name: "E2E Personel" };
export const DEMO_MEMBER = { phone: "+905550000001", phoneLocal: "0555 000 00 01", code: "DEMRZN", firstName: "Demo" };

let pool: pg.Pool | null = null;
export function db(): pg.Pool {
  pool ??= new pg.Pool({ connectionString: testDatabaseUrl().replace(/\?schema=public$/, ""), max: 3 });
  return pool;
}
export async function closeDb() {
  await pool?.end();
  pool = null;
}

export function uid() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
let phoneSeq = 0;
export function e2ePhone(): { e164: string; local: string } {
  phoneSeq++;
  const n = String(((Date.now() % 100_000) * 100 + (phoneSeq % 100) + Math.floor(Math.random() * 100)) % 10_000_000).padStart(7, "0");
  const e164 = `${MARK.phonePrefix}${n}`;
  return { e164, local: `0${e164.slice(3, 6)} ${e164.slice(6, 9)} ${e164.slice(9, 11)} ${e164.slice(11)}` };
}

export function ownerCredentials() {
  const email = process.env.ADMIN_SEED_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_SEED_PASSWORD;
  if (!email || !password) throw new Error("ADMIN_SEED_EMAIL / ADMIN_SEED_PASSWORD .env'de tanımlı olmalı");
  return { email, password };
}
export function memberPassword() {
  const pw = process.env.SEED_MEMBER_PASSWORD;
  if (!pw) throw new Error("SEED_MEMBER_PASSWORD .env'de tanımlı olmalı");
  return pw;
}

/** src/lib/crypto.ts encryptField ile aynı biçim: "v1:" + base64(iv | tag | ct), AAD = "totp:<userId>" */
function encryptTotp(userId: string, secret: string): string {
  const key = Buffer.from(process.env.TOTP_ENC_KEY ?? "", "hex");
  if (key.length !== 32) throw new Error("TOTP_ENC_KEY tanımlı değil");
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key, iv);
  c.setAAD(Buffer.from(`totp:${userId}`));
  const ct = Buffer.concat([c.update(secret, "utf8"), c.final()]);
  return `v1:${Buffer.concat([iv, c.getAuthTag(), ct]).toString("base64")}`;
}

export function totpCode(secret = OWNER_TOTP_SECRET, at = Date.now()) {
  return new TOTP({ secret: Secret.fromBase32(secret), digits: 6, period: 30, algorithm: "SHA1" }).generate({ timestamp: at });
}

/** OWNER'a bilinen TOTP sırrını kurar, STAFF kullanıcısını oluşturur (test DB). */
export async function prepareAdmins() {
  const q = db();
  const { email } = ownerCredentials();
  const owner = await q.query<{ id: string }>(`SELECT id FROM "AdminUser" WHERE email = $1`, [email]);
  if (!owner.rows[0]) throw new Error("OWNER yok — seed çalışmadı mı?");
  await q.query(
    `UPDATE "AdminUser" SET "totpSecretEnc" = $2, "totpEnabledAt" = now(), "totpLastUsedStep" = NULL, "failedLoginCount" = 0, "lockedUntil" = NULL WHERE id = $1`,
    [owner.rows[0].id, encryptTotp(owner.rows[0].id, OWNER_TOTP_SECRET)],
  );
  const hash = await bcrypt.hash(STAFF.password, 10);
  await q.query(
    `INSERT INTO "AdminUser" (id, email, name, role, "passwordHash", "isActive", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, 'STAFF', $4, true, now(), now())
     ON CONFLICT (email) DO UPDATE SET "passwordHash" = EXCLUDED."passwordHash", "isActive" = true, "failedLoginCount" = 0, "lockedUntil" = NULL`,
    [`e2estaff${uid()}`, STAFF.email, STAFF.name, hash],
  );
}

export async function resetLocks() {
  await db().query(`DELETE FROM "RateLimit"`);
  await db().query(`UPDATE "AdminUser" SET "failedLoginCount" = 0, "lockedUntil" = NULL`);
  await db().query(`UPDATE "Member" SET "failedLoginCount" = 0, "lockedUntil" = NULL`);
}

/** TOTP tekrar oynatma koruması aynı 30 sn adımında ikinci girişi reddeder; test DB'de son adımı sıfırlar. */
export async function resetTotpStep() {
  await db().query(`UPDATE "AdminUser" SET "totpLastUsedStep" = NULL WHERE email = $1`, [ownerCredentials().email]);
}

export async function cleanupE2E() {
  const q = db();
  await q.query(`DELETE FROM "Lead" WHERE "fullName" LIKE $1 OR phone LIKE $2`, [`${MARK.name} %`, `${MARK.phonePrefix}%`]);
  await q.query(`DELETE FROM "PrivateMedia" WHERE "ownerMemberId" IN (SELECT id FROM "Member" WHERE phone LIKE $1)`, [`${MARK.phonePrefix}%`]);
  await q.query(`DELETE FROM "Member" WHERE phone LIKE $1`, [`${MARK.phonePrefix}%`]);
  // Demo üyenin e2e'de eklediği ölçümler (seed'dekiler dışında) — 1 saatten yeni olanlar
  await q.query(`DELETE FROM "ProgressEntry" WHERE "memberId" IN (SELECT id FROM "Member" WHERE phone = $1) AND "createdAt" > now() - interval '6 hours' AND "createdByAdmin" = false AND note IS NULL AND "recordedOn" > current_date - 3`, [DEMO_MEMBER.phone]);
  await q.query(`DELETE FROM "Post" WHERE slug LIKE $1`, [`${MARK.slugPrefix}%`]);
  await q.query(`DELETE FROM "Service" WHERE slug LIKE $1`, [`${MARK.slugPrefix}%`]);
  // e2e'de yüklenen medya (alt metni "E2E …"); dosyalar geçici E2E_UPLOAD_DIR'de kalır
  await q.query(`DELETE FROM "Media" WHERE alt LIKE 'E2E%' AND id NOT IN (SELECT "coverId" FROM "Post" WHERE "coverId" IS NOT NULL)`);
  await q.query(`DELETE FROM "ClassBooking" WHERE "memberId" IN (SELECT id FROM "Member" WHERE phone = $1)`, [DEMO_MEMBER.phone]);
  await q.query(`UPDATE "Service" SET "isPublished" = true WHERE slug = 'crossfit'`);
}

/** Panel girişi: e-posta + şifre → gerçek TOTP kodu. */
export async function panelLogin(page: Page, next?: string) {
  const { email, password } = ownerCredentials();
  await resetTotpStep();
  await page.goto(next ? `/panel/giris?next=${encodeURIComponent(next)}` : "/panel/giris");
  await page.waitForLoadState("load");
  await expect(async () => {
    await page.getByLabel("E-posta").fill(email);
    await page.getByLabel("Şifre").fill(password);
    await page.waitForTimeout(150);
    await expect(page.getByLabel("E-posta")).toHaveValue(email, { timeout: 500 });
  }).toPass({ timeout: 15_000 });
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await expect(page).toHaveURL(/\/panel\/giris\/dogrulama/);
  await page.getByRole("textbox", { name: "Doğrulama kodu", exact: true }).fill(totpCode());
  await page.getByRole("textbox", { name: "Doğrulama kodu", exact: true }).press("Enter");
  await expect(page).not.toHaveURL(/\/giris/);
}

export async function memberLogin(page: Page, phone: string, password: string, path = "/uye/giris") {
  await page.goto(path);
  await page.waitForLoadState("load");
  // Hidrasyon bitmeden doldurulan alan sıfırlanabiliyor → değer tutana kadar yeniden doldur
  await expect(async () => {
    await page.getByRole("textbox", { name: "Telefon" }).fill(phone);
    await page.getByRole("textbox", { name: "Şifre", exact: true }).fill(password);
    await page.waitForTimeout(150);
    await expect(page.getByRole("textbox", { name: "Telefon" })).toHaveValue(phone, { timeout: 500 });
  }).toPass({ timeout: 15_000 });
  await page.getByRole("button", { name: /Giriş/ }).click();
  await expect(page).toHaveURL(/\/uye\/?$/);
}

/** Konsol hatalarını toplar (http://localhost'ta upgrade-insecure-requests kaynaklı SSL hataları hariç). */
export function collectConsoleErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" && !/ERR_SSL_PROTOCOL_ERROR|net::ERR_/.test(m.text())) errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

export async function noHorizontalOverflow(page: Page) {
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(sw, `yatay taşma: scrollWidth ${sw} > clientWidth ${cw}`).toBeLessThanOrEqual(cw + 1);
}

export const PUBLIC_PAGES = [
  "/", "/hakkimizda", "/hizmetler", "/hizmetler/fitness", "/egitmenler", "/egitmenler/egitmen-1", "/paketler", "/ders-programi",
  "/program-testi", "/donusumler", "/hesaplayicilar", "/galeri", "/blog", "/blog/yeni-baslayanlar-icin-ilk-4-hafta",
  "/ucretsiz-deneme", `/davet/${DEMO_MEMBER.code}`, "/iletisim", "/kvkk", "/gizlilik-politikasi", "/cerez-politikasi",
] as const;

/** global-setup'ta TEK kez (şifre + gerçek TOTP) açılan panel oturumu. TOTP tekrar oynatma koruması
 * aynı 30 sn adımında ikinci girişi reddettiği için paralel worker'lar bu ortak oturumu kullanır. */
export const PANEL_STATE = path.join(__dirname, "../../test-results/.auth/panel.json"); // test-results gitignore'da
export async function panelPage(browser: Browser): Promise<Page> {
  if (!existsSync(PANEL_STATE)) throw new Error("Panel oturumu yok (global-setup)");
  const ctx = await browser.newContext({ storageState: PANEL_STATE });
  return ctx.newPage();
}
