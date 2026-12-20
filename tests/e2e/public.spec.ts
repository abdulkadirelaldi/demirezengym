// Public sayfalar: 200 + başlık/metadata, 404, sitemap/robots, JSON-LD, hero, yatay taşma, mobil menü.
import { expect, test } from "@playwright/test";
import { DEMO_MEMBER, PUBLIC_PAGES, collectConsoleErrors, noHorizontalOverflow } from "./helpers";

test.describe("tüm public sayfalar", () => {
  for (const path of PUBLIC_PAGES) {
    test(`${path} → 200, başlık, açıklama, tek h1, konsol hatası yok`, async ({ page }) => {
      const errors = collectConsoleErrors(page);
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page).toHaveTitle(/Demirezen/);
      const desc = await page.locator('meta[name="description"]').getAttribute("content");
      expect(desc?.length ?? 0).toBeGreaterThan(30);
      expect(desc!.length).toBeLessThanOrEqual(200);
      await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.locator('html[lang="tr"]')).toHaveCount(1);
      // "garanti / kesin sonuç / en iyi" gibi sağlık iddiaları yok
      expect(await page.locator("main").innerText()).not.toMatch(/garanti(li)?\b|kesin sonuç|en iyi /i);
      await noHorizontalOverflow(page);
      expect(errors, errors.join("\n")).toEqual([]);
    });
  }

  test("sayfa başlıkları birbirinden farklı", async ({ page }) => {
    const titles = new Set<string>();
    for (const p of PUBLIC_PAGES) {
      await page.goto(p);
      titles.add(await page.title());
    }
    expect(titles.size).toBe(PUBLIC_PAGES.length);
  });
});

test("404 sayfası: durum 404, Türkçe, ana sayfa bağlantısı, noindex", async ({ page }) => {
  const res = await page.goto("/boyle-bir-sayfa-yok");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: /ana sayfa/i }).first()).toBeVisible();
  expect(await page.locator('meta[name="robots"]').first().getAttribute("content")).toMatch(/noindex/);
  for (const p of ["/hizmetler/olmayan-hizmet", "/blog/olmayan-yazi", "/egitmenler/yok"]) {
    expect((await page.goto(p))?.status(), p).toBe(404);
  }
  // Geçersiz davet kodu: tasarım gereği 200 + genel deneme formu, kod formda taşınmaz
  expect((await page.goto("/davet/ZZZZZZ"))?.status()).toBe(200);
  await expect(page.getByText(/artık geçerli değil/)).toBeVisible();
  await expect(page.locator('input[name="referralCode"]')).toHaveCount(0);
});

test("robots.txt /panel ve /uye'yi engeller; sitemap public sayfaları içerir, panel/üye içermez", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(/Disallow: \/panel/);
  expect(robots).toMatch(/Disallow: \/uye/);
  expect(robots).toMatch(/Sitemap: .*\/sitemap\.xml/);
  const res = await request.get("/sitemap.xml");
  expect(res.status()).toBe(200);
  const xml = await res.text();
  for (const p of ["/hizmetler/fitness", "/blog/yeni-baslayanlar-icin-ilk-4-hafta", "/program-testi", "/egitmenler/egitmen-1"]) expect(xml).toContain(p);
  expect(xml).not.toMatch(/\/panel|\/uye|\/davet\//);
});

test("JSON-LD: geçerli JSON, ExerciseGym/LocalBusiness; blogda BlogPosting", async ({ page }) => {
  await page.goto("/");
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(blocks.length).toBeGreaterThan(0);
  const parsed = blocks.map((b) => JSON.parse(b));
  const types = JSON.stringify(parsed);
  expect(types).toMatch(/ExerciseGym/);
  expect(types).toMatch(/LocalBusiness/);
  expect(types).toMatch(/Atakum/);
  await page.goto("/blog/yeni-baslayanlar-icin-ilk-4-hafta");
  const post = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((b) => JSON.parse(b));
  expect(JSON.stringify(post)).toMatch(/BlogPosting/);
});

test.describe("ana sayfa", () => {
  test("hero görünür, CTA'lar çalışır", async ({ page }) => {
    await page.goto("/");
    const hero = page.locator('section[aria-labelledby="hero-title"]');
    await expect(hero).toBeVisible();
    await expect(hero.getByRole("link", { name: "Hemen başla" })).toHaveAttribute("href", "/ucretsiz-deneme");
    const box = await hero.boundingBox();
    expect(box!.height).toBeGreaterThan(400);
    await hero.getByRole("link", { name: "Programını bul" }).click();
    await expect(page).toHaveURL(/\/program-testi$/);
  });

  test("SSS yanıtları Markdown olarak çizilir, ham ** görünmez", async ({ page }) => {
    await page.goto("/");
    const faq = page.locator("#sss");
    await faq.locator("details").evaluateAll((all) => all.forEach((d) => d.setAttribute("open", "")));
    await expect(faq.locator("strong").first()).toBeVisible();
    expect(await faq.innerText()).not.toContain("**");
  });

  for (const width of [360, 375, 1440]) {
    test(`yatay taşma yok @${width}px (ana sayfa + yoğun sayfalar)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const p of ["/", "/ders-programi", "/hesaplayicilar", "/paketler", "/blog", "/program-testi", "/uye/giris", "/panel/giris"]) {
        await page.goto(p);
        await page.waitForLoadState("networkidle");
        await noHorizontalOverflow(page);
      }
    });
  }
});

test.describe("mobil menü (klavye)", () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test("Tab ile aç, odak tuzağı, Escape ile kapat ve odak düğmeye döner", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Menüyü aç" });
    await expect(toggle).toBeVisible();
    await toggle.focus();
    await page.keyboard.press("Enter");
    const closeBtn = page.getByRole("button", { name: "Menüyü kapat" });
    await expect(closeBtn).toHaveAttribute("aria-expanded", "true");
    const nav = page.getByRole("navigation", { name: "Mobil menü" });
    await expect(nav).toBeVisible();
    // Odak menü içinde kalır
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press("Tab");
      const inside = await page.evaluate(() => {
        const a = document.activeElement;
        return !!a && (!!a.closest('nav[aria-label="Mobil menü"]') || a.getAttribute("aria-label") === "Menüyü kapat" || !!a.closest("[id]")?.querySelector('nav[aria-label="Mobil menü"]'));
      });
      expect(inside).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Menüyü aç" })).toBeFocused();
    await expect(nav).toBeHidden();
    // Bağlantı ile gezinme
    await page.getByRole("button", { name: "Menüyü aç" }).click();
    await nav.getByRole("link", { name: /Hizmetler/ }).first().click();
    await expect(page).toHaveURL(/\/hizmetler$/);
  });
});

test("davet sayfası: davet edenin adı görünür, kod gizli alanda, soyad/telefon yok", async ({ page }) => {
  await page.goto(`/davet/${DEMO_MEMBER.code}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(DEMO_MEMBER.firstName);
  await expect(page.locator('input[type="hidden"][name="referralCode"]')).toHaveValue(DEMO_MEMBER.code);
  const text = await page.locator("main").innerText();
  expect(text).not.toContain("Üye");
  expect(text).not.toContain("0555");
  expect(await page.locator('meta[name="robots"]').first().getAttribute("content")).toMatch(/noindex/);
});
