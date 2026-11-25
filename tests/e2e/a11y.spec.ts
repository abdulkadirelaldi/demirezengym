// Erişilebilirlik: axe-core (WCAG 2.1 A/AA) — kritik/ciddi ihlal 0. Tüm public sayfalar + üye girişi + panel girişi.
import AxeBuilder from "@axe-core/playwright";
import { appendFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { PUBLIC_PAGES } from "./helpers";

const PAGES = [...PUBLIC_PAGES, "/uye/giris", "/uye/sifremi-unuttum", "/panel/giris", "/boyle-bir-sayfa-yok"];

async function audit(page: Page) {
  // Giriş animasyonları bitsin (yarı saydam ara kareler yanlış kontrast hatası üretmesin)
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForLoadState("networkidle");
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const serious = r.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
  return { serious, all: r.violations };
}

for (const path of PAGES) {
  test(`axe: ${path}`, async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    const { serious, all } = await audit(page);
    const summary = serious.map((v) => `${v.impact} ${v.id}: ${v.help} → ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
    if (process.env.AXE_LOG) appendFileSync(process.env.AXE_LOG, `${info.project.name}\t${path}\t${summary.join(" ;; ") || "OK"}\n`);
    info.annotations.push({ type: "axe", description: `${all.length} ihlal (${serious.length} kritik/ciddi)` });
    expect(serious, summary.join("\n")).toEqual([]);
  });
}

test("axe: program testi sonuç ekranı ve deneme formu hata durumu", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ucretsiz-deneme");
  await page.getByRole("button", { name: "Ücretsiz deneme günü al" }).click();
  await page.waitForTimeout(300);
  const { serious } = await audit(page);
  expect(serious.map((v) => v.id)).toEqual([]);
});
