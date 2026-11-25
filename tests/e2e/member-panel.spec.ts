// Üye yolculuğu ve panel içerik akışları (yalnızca desktop; veri değiştirir).
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { DEMO_MEMBER, MARK, closeDb, db, e2ePhone, memberLogin, memberPassword, resetLocks, uid } from "./helpers";
import { panelPage } from "./helpers";

test.beforeEach(async ({}, info) => {
  test.skip(info.project.name !== "desktop", "Veri değiştiren akışlar yalnızca masaüstünde");
  await resetLocks();
});
test.afterAll(async () => closeDb());


const FILES = path.join(__dirname, "../../test-results/e2e-files");
async function jpegFile(name: string, bytes: number): Promise<string> {
  mkdirSync(FILES, { recursive: true });
  const base = await sharp({ create: { width: 800, height: 600, channels: 3, background: "#7a1214" } }).jpeg({ quality: 90 }).toBuffer();
  const file = path.join(FILES, name);
  // JPEG EOI sonrasına dolgu: geçerli JPEG kalır, dosya boyutu hedefe ulaşır
  writeFileSync(file, Buffer.concat([base, Buffer.alloc(Math.max(0, bytes - base.length), 0)]));
  return file;
}
const MB = 1024 * 1024;
const ORIGIN = `http://localhost:${process.env.E2E_PORT ?? 3100}`;
const MEMBER_PW = "E2e-Uye-Sifre-Guclu-9";

test("üye yolculuğu: panelde yeni üye → davet → şifre → portal → ölçüm + foto → rezervasyon/iptal → profil → çıkış", async ({ browser }) => {
  test.setTimeout(180_000);
  // 1) Panel: yeni üye + üyelik
  const p = await panelPage(browser);
  await p.goto("/panel/uyeler/yeni");
  const { local, e164 } = e2ePhone();
  await p.getByRole("textbox", { name: "Ad", exact: true }).fill("E2E");
  await p.getByRole("textbox", { name: "Soyad", exact: true }).fill(`Üye ${uid()}`);
  await p.getByRole("textbox", { name: "Cep telefonu" }).fill(local);
  await p.getByRole("combobox", { name: "Paket" }).selectOption({ label: "Aylık Üyelik (30 gün)" });
  await p.getByRole("button", { name: "Üyeyi oluştur ve davet linki üret" }).click();
  const status = p.getByRole("status").filter({ hasText: "/uye/davet/" });
  await expect(status).toBeVisible();
  const invite = /(http:\/\/localhost:\d+\/uye\/davet\/[A-Za-z0-9_-]+)/.exec(await status.innerText())?.[1];
  expect(invite).toBeTruthy();
  await expect(status.getByRole("link", { name: "WhatsApp ile gönder" })).toHaveAttribute("href", /^https:\/\/wa\.me\/90553/);

  // 2) Üye: davet linki → şifre belirle
  const mctx = await browser.newContext();
  const m = await mctx.newPage();
  const inviteRes = await m.goto(new URL(invite!).pathname);
  expect(inviteRes?.headers()["referrer-policy"]).toBe("no-referrer");
  await m.getByRole("textbox", { name: "Şifre", exact: true }).fill(MEMBER_PW);
  await m.getByRole("textbox", { name: "Şifre (tekrar)" }).fill(MEMBER_PW);
  await m.getByRole("checkbox", { name: /KVKK/ }).check();
  await m.getByRole("button", { name: "Hesabımı oluştur" }).click();
  await expect(m).toHaveURL(/\/uye$/);
  await expect(m.getByRole("heading", { level: 1 })).toContainText("E2E");
  // Link ikinci kez kullanılamaz
  const again = await mctx.newPage();
  await again.goto(new URL(invite!).pathname);
  await expect(again.getByText(/süresi dolmuş|geçersiz|kullanılmış/i).first()).toBeVisible();
  await again.close();

  // 3) Ölçüm ekle (iki kayıt → grafik) + foto (≈2 MB ve ≈7 MB)
  await m.goto("/uye/ilerleme");
  const dateInput = m.getByLabel("Tarih");
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
  const yesterday = new Date(Date.parse(`${today}T12:00:00Z`) - 86400_000).toISOString().slice(0, 10);
  await dateInput.fill(yesterday);
  await m.getByRole("spinbutton", { name: /^Kilo/ }).fill("84,2".replace(",", "."));
  await m.locator("#progress-photo").setInputFiles(await jpegFile("ilerleme-2mb.jpg", 2 * MB));
  await m.getByRole("button", { name: "Kaydet" }).click();
  await expect(m.getByText("Ölçümün kaydedildi.").first()).toBeVisible({ timeout: 20_000 });

  await m.goto("/uye/ilerleme");
  await m.getByLabel("Tarih").fill(today!);
  await m.getByRole("spinbutton", { name: /^Kilo/ }).fill("83.4");
  await m.locator("#progress-photo").setInputFiles(await jpegFile("ilerleme-7mb.jpg", 7 * MB));
  await m.getByRole("button", { name: "Kaydet" }).click();
  await expect(m.getByText("Ölçümün kaydedildi.").first()).toBeVisible({ timeout: 30_000 });
  await m.goto("/uye/ilerleme");
  await expect(m.getByRole("img", { name: /Kilo grafiği: 2 kayıt/ })).toBeVisible();
  const { rows: photos } = await db().query(
    `SELECT pm.id FROM "PrivateMedia" pm JOIN "Member" mb ON mb.id = pm."ownerMemberId" WHERE mb.phone = $1`, [e164]);
  expect(photos).toHaveLength(2);
  // Foto: sahibine 200 + no-store
  const own = await m.request.get(`/uye/foto/${photos[0].id}`);
  expect(own.status()).toBe(200);
  expect(own.headers()["cache-control"]).toMatch(/no-store/);

  // 4) Ders rezervasyonu → rezervasyonlarım → iptal
  await m.goto("/uye/dersler");
  // En uzak dersi seç: iptal için derse ≥ 2 saat kalmalı (testin günün saatine bağlı olmaması için)
  const book = m.getByRole("button", { name: /^Rezerve et:/ }).last();
  await expect(book).toBeVisible();
  const label = (await book.getAttribute("aria-label"))!.replace(/^Rezerve et: /, "");
  await book.click();
  await expect(m.getByRole("button", { name: `İptal et: ${label}` })).toBeVisible();
  // Buton iyimser (optimistic) güncellenir; sayfadan ayrılmadan önce sunucunun kaydı yazmasını bekle
  await expect
    .poll(async () => (await db().query(`SELECT count(*)::int AS n FROM "ClassBooking" b JOIN "Member" mb ON mb.id = b."memberId" WHERE mb.phone = $1 AND b.status = 'BOOKED'`, [e164])).rows[0].n)
    .toBe(1);
  await m.goto("/uye/rezervasyonlarim");
  const cancel = m.getByRole("button", { name: `İptal et: ${label}` }).first();
  await expect(cancel).toBeVisible();
  await cancel.click();
  await expect(m.getByText(/iptal edildi/i).first()).toBeVisible();
  const { rows: bk } = await db().query(
    `SELECT b.status FROM "ClassBooking" b JOIN "Member" mb ON mb.id = b."memberId" WHERE mb.phone = $1`, [e164]);
  expect(bk.map((r) => r.status)).toEqual(["CANCELLED"]);

  // 5) Profil
  await m.goto("/uye/profil");
  await m.getByRole("textbox", { name: /E-posta/ }).fill(`uye-${uid()}@${MARK.emailDomain}`);
  await m.getByRole("textbox", { name: /Hedeflerin/ }).fill("Kuvvet kazanmak");
  await m.getByRole("button", { name: "Kaydet" }).first().click();
  await expect(m.getByText("Bilgilerin güncellendi.").first()).toBeVisible();

  // 6) Davet et sayfası: kod + WhatsApp paylaş
  await m.goto("/uye/davet-et");
  const { rows: code } = await db().query(`SELECT "referralCode" FROM "Member" WHERE phone = $1`, [e164]);
  await expect(m.getByText(code[0].referralCode).first()).toBeVisible();
  await expect(m.locator('a[href^="https://wa.me/"]').first()).toBeVisible();

  // 7) Çıkış → korumalı sayfalar girişe yönlenir
  await m.getByRole("button", { name: /Çıkış/ }).first().click();
  await expect(m).toHaveURL(/\/uye\/giris/);
  await m.goto("/uye/ilerleme");
  await expect(m).toHaveURL(/\/uye\/giris/);
  await mctx.close();
});

test("oturumsuz /uye/* ve /panel/* → giriş sayfasına yönlenir (next korunur)", async ({ page }) => {
  for (const p of ["/uye", "/uye/ilerleme", "/uye/dersler", "/uye/rezervasyonlarim", "/uye/davet-et", "/uye/profil"]) {
    await page.goto(p);
    await expect(page, p).toHaveURL(/\/uye\/giris/);
  }
  for (const p of ["/panel", "/panel/uyeler", "/panel/ayarlar", "/panel/medya"]) {
    await page.goto(p);
    await expect(page, p).toHaveURL(/\/panel\/giris/);
  }
});

test("panel: blog yazısı (markdown + görsel) → yayınla → public blogda hemen görünür; taslağa al → kaybolur", async ({ browser, page }) => {
  const p = await panelPage(browser);
  // Görseli panel medya API'si ile yükle (aynı köken, panel oturumu)
  const img = await sharp({ create: { width: 1600, height: 900, channels: 3, background: "#e01e22" } }).jpeg().toBuffer();
  const up = await p.request.post("/panel/api/media?name=blog.jpg&alt=E2E%20kapak", { data: img, headers: { "content-type": "application/octet-stream", origin: ORIGIN } });
  expect(up.status()).toBe(201);
  const media = (await up.json()).media as { id: string; url: string };

  const title = `E2E Yazı ${uid()}`;
  const slug = `${MARK.slugPrefix}${uid()}`;
  await p.goto("/panel/blog/yeni");
  await p.getByRole("textbox", { name: "Başlık", exact: true }).fill(title);
  await p.getByRole("textbox", { name: "Adres (slug)" }).fill(slug);
  await p.getByRole("textbox", { name: "Özet" }).fill("E2E özet metni");
  await p.getByRole("textbox", { name: "İçerik" }).fill(`## Alt başlık\n\n**Kalın** metin ve [bağlantı](https://example.com).\n\n![E2E görsel](${media.url})\n\n<script>window.__xss=1</script>`);
  await p.getByRole("checkbox", { name: /Yayında/ }).check();
  await p.getByRole("button", { name: "Yazıyı oluştur" }).click();
  await expect(p).toHaveURL(/\/panel\/blog\/[a-z0-9]+\?kaydedildi=1/);

  await page.goto("/blog");
  await expect(page.getByRole("link", { name: new RegExp(title) }).first()).toBeVisible();
  await page.goto(`/blog/${slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(page.getByRole("heading", { name: "Alt başlık" })).toBeVisible();
  await expect(page.locator(`img[src="${media.url}"]`)).toBeVisible();
  await expect(page.getByRole("link", { name: "bağlantı" })).toHaveAttribute("rel", /noopener/);
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
  expect(await page.locator("article script:not([type])").count()).toBe(0);

  // Taslağa al
  await p.getByRole("checkbox", { name: /Yayında/ }).uncheck();
  await p.getByRole("button", { name: /kaydet/i }).first().click();
  await expect(p.getByText("Kaydedildi (taslak).").first()).toBeVisible();
  expect((await page.goto(`/blog/${slug}`))?.status()).toBe(404);
});

test("panel: ayarlarda hero başlığı değişince ana sayfada hemen görünür", async ({ browser, page }) => {
  const p = await panelPage(browser);
  const { rows } = await db().query(`SELECT "heroTitle" FROM "SiteSettings" WHERE id = 'singleton'`);
  const original = rows[0].heroTitle as string;
  const fresh = `GÜÇ ${uid().slice(-4).toUpperCase()}`;
  try {
    await p.goto("/panel/ayarlar");
    await p.getByRole("textbox", { name: "Dev başlık" }).fill(fresh);
    await p.getByRole("button", { name: "Ayarları kaydet" }).click();
    await expect(p.getByText(/kaydedildi/i).first()).toBeVisible();
    await page.goto("/");
    await expect(page.getByText(fresh.toLocaleUpperCase("tr-TR")).first()).toBeVisible();
  } finally {
    await p.goto("/panel/ayarlar");
    await p.getByRole("textbox", { name: "Dev başlık" }).fill(original);
    await p.getByRole("button", { name: "Ayarları kaydet" }).click();
    await expect(p.getByText(/kaydedildi/i).first()).toBeVisible();
  }
});

test("panel: hizmet yayından kaldırılınca public listeden ve detaydan çıkar; geri alınca döner", async ({ browser, page }) => {
  const p = await panelPage(browser);
  await p.goto("/panel/icerik/hizmetler");
  await p.getByRole("link", { name: "Crossfit", exact: true }).click();
  const publish = p.getByRole("checkbox", { name: "Sitede yayında" });
  try {
    await publish.uncheck();
    await p.getByRole("button", { name: "Değişiklikleri kaydet" }).click();
    await expect
      .poll(async () => (await db().query(`SELECT "isPublished" FROM "Service" WHERE slug = 'crossfit'`)).rows[0].isPublished)
      .toBe(false);
    await page.goto("/hizmetler");
    await expect(page.locator('a[href="/hizmetler/fitness"]').first()).toBeVisible();
    await expect(page.locator('main a[href="/hizmetler/crossfit"]')).toHaveCount(0);
    expect((await page.goto("/hizmetler/crossfit"))?.status()).toBe(404);
  } finally {
    await p.reload();
    await p.getByRole("checkbox", { name: "Sitede yayında" }).check();
    await p.getByRole("button", { name: "Değişiklikleri kaydet" }).click();
    await expect
      .poll(async () => (await db().query(`SELECT "isPublished" FROM "Service" WHERE slug = 'crossfit'`)).rows[0].isPublished)
      .toBe(true);
  }
  await page.goto("/hizmetler");
  await expect(page.locator('main a[href="/hizmetler/crossfit"]').first()).toBeVisible();
  expect((await page.goto("/hizmetler/crossfit"))?.status()).toBe(200);
});

test("panel: medya kütüphanesine görsel + küçük mp4 yükle → /media Range 206", async ({ browser }) => {
  const p = await panelPage(browser);
  await p.goto("/panel/medya");
  const img = await jpegFile("medya.jpg", 300 * 1024);
  await p.locator('input[type="file"]').setInputFiles(img);
  await p.getByRole("textbox", { name: /Alt metin/ }).fill("E2E salon görseli");
  await p.getByRole("button", { name: "Yükle", exact: true }).click();
  await expect(p.getByText("medya.jpg").first()).toBeVisible({ timeout: 20_000 });

  // Küçük MP4 (ISO BMFF imzası) — API üzerinden
  const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.from([0, 0, 2, 0]), Buffer.from("isomiso2"), Buffer.alloc(50_000, 3)]);
  const up = await p.request.post("/panel/api/media?name=klip.mp4&alt=E2E%20video", { data: mp4, headers: { origin: ORIGIN } });
  expect(up.status()).toBe(201);
  const video = (await up.json()).media as { url: string; mimeType: string };
  expect(video.mimeType).toBe("video/mp4");
  const r = await p.request.get(video.url, { headers: { range: "bytes=0-1023" } });
  expect(r.status()).toBe(206);
  expect(r.headers()["content-range"]).toBe(`bytes 0-1023/${mp4.length}`);
  expect(r.headers()["accept-ranges"]).toBe("bytes");
  expect(r.headers()["cache-control"]).toBe("public, max-age=31536000, immutable");
  expect((await r.body()).length).toBe(1024);
  await p.goto("/panel/medya?tur=VIDEO");
  await expect(p.getByText(/klip\.mp4|E2E video/).first()).toBeVisible();
});

test("üye fotoğrafı: 8–9 MB satır içi hata; ≈10 MB (gövde sınırı 9 MB) kullanıcı dostu hata vermeli, portal çökmemeli", async ({ page }) => {
  await memberLogin(page, DEMO_MEMBER.phoneLocal, memberPassword());
  const count = async () => (await db().query(`SELECT count(*)::int AS n FROM "ProgressEntry" e JOIN "Member" m ON m.id = e."memberId" WHERE m.phone = $1`, [DEMO_MEMBER.phone])).rows[0].n as number;
  const before = await count();

  await page.goto("/uye/ilerleme");
  await page.getByRole("spinbutton", { name: /^Kilo/ }).fill("90");
  await page.locator("#progress-photo").setInputFiles(await jpegFile("ilerleme-8_5mb.jpg", 8.5 * MB));
  await page.getByRole("button", { name: "Kaydet" }).click();
  await expect(page.locator("#progress-photo-error")).toContainText("en fazla 8 MB");
  expect(await count()).toBe(before);

  // HATA BUG-04 (Frontend, A-09 ile aynı kök): 9 MB üstü gövde server action'da 413 → istemci 500 alır ve
  // tüm portal error.tsx "Bir sorun oluştu" ekranına düşer; girilen ölçümler kaybolur. İstemci tarafı boyut kontrolü gerekli.
  await page.goto("/uye/ilerleme");
  await page.getByRole("spinbutton", { name: /^Kilo/ }).fill("90");
  await page.locator("#progress-photo").setInputFiles(await jpegFile("ilerleme-10mb.jpg", 10 * MB));
  await page.getByRole("button", { name: "Kaydet" }).click();
  await expect(page.getByText(/en fazla 8 MB olabilir|çok büyük/).filter({ visible: true }).and(page.locator("[role=alert], #progress-photo-error, [aria-live]"))).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("heading", { name: /Bir sorun oluştu/i })).toHaveCount(0);
  expect(await count()).toBe(before);
});
