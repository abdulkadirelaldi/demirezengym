// Uçtan uca iş akışları (yalnızca desktop; veri değiştirir, sırayla çalışır).
import { expect, test, type Page } from "@playwright/test";
import { DEMO_MEMBER, MARK, closeDb, collectConsoleErrors, db, e2ePhone, resetLocks, uid } from "./helpers";
import { panelPage } from "./helpers";

test.beforeEach(async ({}, info) => {
  test.skip(info.project.name !== "desktop", "Veri değiştiren akışlar yalnızca masaüstünde");
  await resetLocks();
});
test.afterAll(async () => closeDb());


async function leadByName(name: string) {
  const { rows } = await db().query(`SELECT l.*, r.status AS "rewardStatus" FROM "Lead" l LEFT JOIN "ReferralReward" r ON r."leadId" = l.id WHERE l."fullName" = $1`, [name]);
  return rows[0] as { id: string; source: string; payload: unknown; rewardStatus: string | null; status: string } | undefined;
}

async function fillLead(page: Page, name: string, phone: string) {
  await page.getByRole("textbox", { name: "Ad soyad" }).fill(name);
  await page.getByRole("textbox", { name: "Telefon" }).fill(phone);
  await page.getByRole("checkbox", { name: /KVKK Aydınlatma Metni/ }).check();
}

test("program testi klavyeyle uçtan uca → QUIZ deneme talebi → panelde aday", async ({ page, browser }) => {
  const errors = collectConsoleErrors(page);
  await page.goto("/program-testi");
  // 6 adım: ilk radyoya odaklan, ok tuşuyla seç, Enter ile ilerle
  const picks = ["Kontrollü güçlenme", "Yeni başlıyorum", "3 gün", "Akşam", "Kişisel antrenörle", "Ağrı ya da eski bir sakatlık"];
  for (const [i, label] of picks.entries()) {
    await expect(page.getByText(`Soru ${i + 1} / 6`)).toBeVisible();
    const radio = page.getByRole("radio", { name: new RegExp(`^${label}`) });
    await page.getByRole("radio").first().focus();
    // Hedef seçeneğe ok tuşlarıyla git
    for (let k = 0; k < 10 && !(await radio.isChecked()); k++) await page.keyboard.press("ArrowDown");
    await expect(radio).toBeChecked();
    await page.keyboard.press("Enter");
  }
  const result = page.getByRole("heading", { level: 2 }).filter({ hasText: /programı/ }).first();
  await expect(result).toBeVisible();
  await expect(result).toContainText(/Kontrollü güçlenme/i);
  await expect(page.getByText("Fizyoterapi").first()).toBeVisible();
  await expect(page.getByText(/kişiden kişiye değişir/)).toBeVisible();
  // Haftalık plan: 3 gün
  const plan = page.locator('section[aria-labelledby="haftalik-plan"]');
  await expect(plan.getByRole("listitem")).toHaveCount(3);

  const name = `${MARK.name} Test ${uid()}`;
  const { local } = e2ePhone();
  await fillLead(page, name, local);
  await page.getByRole("button", { name: "Deneme günümü planla" }).click();
  await expect(page.getByRole("status").filter({ hasText: /alındı/ })).toBeVisible();
  const lead = await leadByName(name);
  expect(lead).toMatchObject({ source: "QUIZ" });
  expect(lead?.payload).toMatchObject({ quizAnswers: { goal: "rehab", level: "beginner", daysPerWeek: 3, preferredTime: "EVENING", style: "pt", limitation: "injury" } });
  expect(errors).toEqual([]);

  const p = await panelPage(browser);
  await p.goto("/panel/adaylar?durum=NEW");
  const row = p.getByRole("link", { name }).first();
  await expect(row).toBeVisible();
  await row.click();
  await expect(p.getByText(/Program testi/).first()).toBeVisible();
  await expect(p.getByText(local).first()).toBeVisible();
});

test("hesaplayıcılar: üç sekme doğru sonuç + rapor formu", async ({ page }) => {
  await page.goto("/hesaplayicilar");
  const panel = page.getByRole("tabpanel");
  await panel.getByRole("spinbutton", { name: /Kilo/ }).fill("70");
  await panel.getByRole("spinbutton", { name: /Boy/ }).fill("175");
  await expect(panel.getByText("22,9", { exact: true })).toBeVisible();
  await expect(panel.getByText("Normal", { exact: true }).first()).toBeVisible();

  await page.getByRole("tab", { name: "Kalori + Makro" }).click();
  await panel.getByText("Erkek", { exact: true }).click();
  await panel.getByRole("spinbutton", { name: "Yaş" }).fill("30");
  await panel.getByRole("spinbutton", { name: /Boy/ }).fill("180");
  await panel.getByRole("spinbutton", { name: /Kilo/ }).fill("80");
  await panel.getByRole("combobox", { name: "Aktivite düzeyi" }).selectOption("moderate");
  await panel.getByText("Kilomu korumak", { exact: true }).click();
  await expect(panel.getByText("2.760", { exact: true })).toBeVisible();
  await expect(panel.getByText(/Bazal: 1\.780 kcal/)).toBeVisible();

  await page.getByRole("tab", { name: "1RM" }).click();
  await panel.getByRole("spinbutton", { name: /Kaldırdığın ağırlık/ }).fill("100");
  await panel.getByRole("spinbutton", { name: "Tekrar sayısı" }).fill("5");
  await expect(panel.getByText("114,5", { exact: true })).toBeVisible();
  await expect(panel.getByRole("table")).toContainText("109");

  // Rapor formu (sunucu yeniden hesaplar)
  await panel.getByRole("button", { name: "Sonucu e-postama gönder" }).click();
  const name = `${MARK.name} Hesap ${uid()}`;
  await panel.getByRole("textbox", { name: "Ad soyad" }).fill(name);
  await panel.getByRole("textbox", { name: "E-posta" }).fill(`hesap-${uid()}@${MARK.emailDomain}`);
  await panel.getByRole("textbox", { name: "Telefon" }).fill(e2ePhone().local);
  await panel.getByRole("checkbox", { name: /KVKK Aydınlatma Metni/ }).check();
  await panel.getByRole("button", { name: "Gönder" }).click();
  await expect(page.getByRole("status").filter({ hasText: /Gönderildi|alındı/ })).toBeVisible();
  const lead = await leadByName(name);
  expect(lead).toMatchObject({ source: "CALCULATOR", payload: { calculator: "onerm", result: { oneRm: 114.5 } } });
});

test("deneme formu (JS açık): hatalar aria ile gösterilir, sonra başarı", async ({ page }) => {
  await page.goto("/ucretsiz-deneme");
  const form = page.locator("form").filter({ has: page.getByRole("button", { name: "Ücretsiz deneme günü al" }) });
  await form.evaluate((f) => ((f as HTMLFormElement).noValidate = true));
  await page.getByRole("textbox", { name: "Telefon" }).fill("0212 555 12 34");
  await page.getByRole("button", { name: "Ücretsiz deneme günü al" }).click();
  const phone = page.getByRole("textbox", { name: "Telefon" });
  await expect(phone).toHaveAttribute("aria-invalid", "true");
  const describedBy = await phone.getAttribute("aria-describedby");
  expect(describedBy).toBeTruthy();
  await expect(page.locator(`[id="${describedBy!.split(" ").at(-1)}"]`)).toContainText(/cep telefonu/i);
  await expect(page.getByRole("checkbox", { name: /KVKK/ })).toHaveAttribute("aria-invalid", "true");

  const name = `${MARK.name} Deneme ${uid()}`;
  await fillLead(page, name, e2ePhone().local);
  await page.getByRole("button", { name: "Ücretsiz deneme günü al" }).click();
  await expect(page.getByRole("status").filter({ hasText: /alındı/ })).toBeVisible();
  expect(await leadByName(name)).toMatchObject({ source: "TRIAL" });
});

test("deneme formu (JS KAPALI): sunucu tarafı gönderim çalışır", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/ucretsiz-deneme");
  const name = `${MARK.name} NoJS ${uid()}`;
  await fillLead(page, name, e2ePhone().local);
  await page.getByRole("button", { name: "Ücretsiz deneme günü al" }).click();
  await page.waitForLoadState("load");
  // Kayıt sunucuda oluşur (progressive enhancement çalışıyor)…
  expect(await leadByName(name)).toMatchObject({ source: "TRIAL" });
  // …ama yanıt sayfası JS olmadan BOŞ: tüm içerik <div hidden> içinde, akış (streaming) betikleri bekleniyor.
  // HATA BUG-01 (bkz. docs/test-report.md). Düzeltilene kadar bu adım kırmızı kalır.
  expect((await page.locator("body").innerText()).trim().length, "JS kapalıyken gönderim sonrası sayfa boş").toBeGreaterThan(0);
  await expect(page.getByText(/alındı/).first()).toBeVisible();
  // JS kapalı + KVKK yok → kayıt yok, hata metni görünür
  await page.goto("/ucretsiz-deneme");
  const name2 = `${MARK.name} NoJS2 ${uid()}`;
  await page.getByRole("textbox", { name: "Ad soyad" }).fill(name2);
  await page.getByRole("textbox", { name: "Telefon" }).fill(e2ePhone().local);
  await page.locator("form").filter({ has: page.getByRole("button", { name: "Ücretsiz deneme günü al" }) }).evaluate((f) => ((f as HTMLFormElement).noValidate = true)).catch(() => {});
  await page.locator('input[name="kvkkConsent"]').evaluate((el) => el.removeAttribute("required")).catch(() => {});
  await page.getByRole("button", { name: "Ücretsiz deneme günü al" }).click();
  await page.waitForLoadState("load");
  expect(await leadByName(name2)).toBeUndefined();
  await ctx.close();
});

test("davet: /davet/<demo kod> → aday + ödül PENDING → panelde üyeye dönüştür → EARNED", async ({ page, browser }) => {
  await page.goto(`/davet/${DEMO_MEMBER.code}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Demo");
  const name = `${MARK.name} Arkadaş ${uid()}`;
  const { local, e164 } = e2ePhone();
  await fillLead(page, name, local);
  await page.getByRole("button", { name: "Ücretsiz deneme günü al" }).click();
  await expect(page.getByRole("status").filter({ hasText: /alındı/ })).toBeVisible();
  const lead = await leadByName(name);
  expect(lead).toMatchObject({ source: "REFERRAL", rewardStatus: "PENDING" });

  const p = await panelPage(browser);
  await p.goto("/panel/referanslar");
  await expect(p.getByText(name).first()).toBeVisible();
  await p.goto(`/panel/adaylar/${lead!.id}`);
  const convert = p.getByRole("form", { name: "Üyeye dönüştür" });
  await expect(convert.getByRole("textbox", { name: "Cep telefonu" })).toHaveValue(/553/);
  await convert.getByRole("button", { name: "Üyeye dönüştür" }).click();
  await expect(p.getByRole("status").filter({ hasText: /\/uye\/davet\// })).toBeVisible();
  const after = await leadByName(name);
  expect(after).toMatchObject({ status: "CONVERTED", rewardStatus: "EARNED" });
  const { rows } = await db().query(`SELECT status, "referredById" FROM "Member" WHERE phone = $1`, [e164]);
  expect(rows[0]).toMatchObject({ status: "INVITED" });
  expect(rows[0].referredById).toBeTruthy();
});
