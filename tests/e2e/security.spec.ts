// Güvenlik regresyonları (prod build): başlıklar, açık yönlendirme, yol geçişi, yükleme, Origin, özel foto IDOR, önbellek.
import { expect, test } from "@playwright/test";
import { DEMO_MEMBER, MARK, closeDb, db, e2ePhone, memberLogin, memberPassword, panelLogin, resetLocks, uid } from "./helpers";
import { panelPage } from "./helpers";

const ORIGIN = `http://localhost:${process.env.E2E_PORT ?? 3100}`;
test.afterAll(async () => closeDb());

test.describe("güvenlik başlıkları", () => {
  test("CSP, HSTS (prod), nosniff, frame-ancestors, Referrer/Permissions-Policy", async ({ request }) => {
    for (const p of ["/", "/blog", "/uye/giris", "/panel/giris"]) {
      const h = (await request.get(p)).headers();
      const csp = h["content-security-policy"] ?? "";
      expect(csp, p).toMatch(/default-src 'self'/);
      expect(csp, p).toMatch(/frame-ancestors 'none'/);
      expect(csp, p).toMatch(/object-src 'none'/);
      expect(csp, p).toMatch(/base-uri 'self'/);
      expect(csp, p).not.toMatch(/unsafe-eval/);
      expect(h["strict-transport-security"], p).toMatch(/max-age=\d{7,}/);
      expect(h["x-content-type-options"], p).toBe("nosniff");
      expect(h["x-frame-options"], p).toBe("DENY");
      expect(h["referrer-policy"], p).toBe("strict-origin-when-cross-origin");
      expect(h["permissions-policy"], p).toMatch(/camera=\(\)/);
      expect(h["x-powered-by"], p).toBeUndefined();
    }
  });
  test("/iletisim CSP frame-src yalnızca https://www.google.com", async ({ request }) => {
    const csp = (await request.get("/iletisim")).headers()["content-security-policy"];
    expect(/frame-src ([^;]+)/.exec(csp)?.[1].trim()).toBe("https://www.google.com");
  });
  test("token sayfaları Referrer-Policy: no-referrer; /uye ve /panel no-store + noindex", async ({ request }) => {
    for (const p of [`/uye/davet/${"a".repeat(43)}`, `/uye/sifre-sifirla/${"a".repeat(43)}`]) {
      expect((await request.get(p)).headers()["referrer-policy"], p).toBe("no-referrer");
    }
    for (const p of ["/uye/giris", "/panel/giris", "/uye", "/panel"]) {
      const r = await request.get(p, { maxRedirects: 0 });
      expect(r.headers()["cache-control"], p).toMatch(/no-store/);
    }
    const page = await request.get("/panel/giris");
    expect(await page.text()).toMatch(/<meta name="robots" content="noindex/);
  });
});

test.describe("açık yönlendirme", () => {
  test.beforeEach(async ({}, info) => {
    test.skip(info.project.name !== "desktop", "giriş denemeleri yalnızca masaüstünde");
    await resetLocks();
  });
  test("panel girişi next=//evil.com → site içinde kalır", async ({ page }) => {
    await panelLogin(page, "//evil.com");
    expect(new URL(page.url()).host).toBe(new URL(ORIGIN).host);
    expect(page.url()).toMatch(/\/panel\/?$/);
  });
  test("üye girişi next=https://evil.com ve /\\evil.com → /uye", async ({ page }) => {
    for (const next of ["https://evil.com/uye", "/\\evil.com", "//evil.com"]) {
      await page.context().clearCookies();
      await memberLogin(page, DEMO_MEMBER.phoneLocal, memberPassword(), `/uye/giris?next=${encodeURIComponent(next)}`);
      expect(new URL(page.url()).host).toBe(new URL(ORIGIN).host);
    }
  });
});

test.describe("/media", () => {
  test("yol geçişi ve geçersiz anahtar → 400/404, içerik sızmaz", async ({ request }) => {
    for (const p of ["/media/..%2f..%2f.env", "/media/%2e%2e/%2e%2e/.env", "/media/..%2fprivate%2fx.webp", "/media/private/2026/11/x.webp", "/media/2026/11/../../../package.json", "/media/2026/11/" + "a".repeat(32) + ".svg"]) {
      const r = await request.get(p);
      expect([400, 404], p).toContain(r.status());
      expect(await r.text(), p).not.toMatch(/DATABASE_URL|"dependencies"/);
    }
  });
});


test.describe("yükleme uç noktası /panel/api/media", () => {
  test.beforeEach(async ({}, info) => {
    test.skip(info.project.name !== "desktop", "yalnızca masaüstünde");
    await resetLocks();
  });
  test("oturumsuz → 401", async ({ request }) => {
    const r = await request.post("/panel/api/media?name=x.jpg", { data: Buffer.from([0xff, 0xd8, 0xff, 0xe0, ...new Array(60).fill(0)]), headers: { origin: ORIGIN } });
    expect(r.status()).toBe(401);
    expect(r.headers()["cache-control"]).toMatch(/no-store/);
  });
  test("oturumlu: yanlış/eksik Origin → 403; SVG ve HTML → 415", async ({ browser }) => {
    const p = await panelPage(browser);
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, ...new Array(60).fill(0)]);
    expect((await p.request.post("/panel/api/media?name=x.jpg", { data: jpeg, headers: { origin: "https://evil.com" } })).status()).toBe(403);
    expect((await p.request.post("/panel/api/media?name=x.jpg", { data: jpeg, headers: { origin: "null" } })).status()).toBe(403);
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(document.domain)"><script>alert(1)</script></svg>');
    expect((await p.request.post("/panel/api/media?name=a.svg", { data: svg, headers: { origin: ORIGIN, "content-type": "image/svg+xml" } })).status()).toBe(415);
    const html = Buffer.from("<!doctype html><html><script>alert(1)</script></html>".padEnd(120));
    expect((await p.request.post("/panel/api/media?name=a.jpg", { data: html, headers: { origin: ORIGIN, "content-type": "image/jpeg" } })).status()).toBe(415);
  });
  test("karşı kökenden server action (CSRF): Origin evil.com ile yeniden gönderilen ayar kaydı reddedilir", async ({ browser }) => {
    const p = await panelPage(browser);
    await p.goto("/panel/ayarlar");
    await p.waitForLoadState("networkidle");
    // Meşru isteği yakala (tarayıcı Origin başlığını değiştirmeye izin vermez), sonra aynı gövdeyi
    // aynı oturum çereziyle ama saldırgan Origin'iyle yeniden gönder.
    const captured = p.waitForRequest((r) => r.method() === "POST" && r.url().includes("/panel/ayarlar"));
    const title = (await p.getByRole("textbox", { name: "Dev başlık" }).inputValue()) || "DEMİREZEN";
    await p.getByRole("button", { name: "Ayarları kaydet" }).click();
    const req = await captured;
    const headers = Object.fromEntries(Object.entries(await req.allHeaders()).filter(([k]) => !k.startsWith(":") && k !== "content-length" && k !== "cookie"));
    const body = (req.postDataBuffer() ?? Buffer.alloc(0)).toString("utf8").split(title).join("CSRF");
    const r = await p.request.fetch(req.url(), { method: "POST", headers: { ...headers, origin: "https://evil.com" }, data: body });
    expect(r.status()).toBeGreaterThanOrEqual(400);
    const { rows } = await db().query(`SELECT "heroTitle" FROM "SiteSettings" WHERE id = 'singleton'`);
    expect(rows[0].heroTitle).not.toBe("CSRF");
  });
});

test.describe("özel fotoğraf IDOR", () => {
  test.beforeEach(async ({}, info) => {
    test.skip(info.project.name !== "desktop", "yalnızca masaüstünde");
    await resetLocks();
  });
  test("/uye/foto/<başkasının id> → 404 (üye), oturumsuz → 401, geçersiz id → 404", async ({ page, request }) => {
    const { e164 } = e2ePhone();
    const memberId = `e2emember${uid()}`;
    const photoId = `e2ephoto${uid()}`;
    await db().query(
      `INSERT INTO "Member" (id, "firstName", "lastName", phone, status, "referralCode", "createdAt", "updatedAt") VALUES ($1, 'E2E', 'Başka', $2, 'ACTIVE', $3, now(), now())`,
      [memberId, e164, uid().toUpperCase().replace(/[^A-Z]/g, "X").slice(0, 8).padEnd(8, "X")],
    );
    await db().query(`INSERT INTO "PrivateMedia" (id, "storageKey", "mimeType", "sizeBytes", "ownerMemberId") VALUES ($1, $2, 'image/webp', 10, $3)`, [photoId, `2026/11/e2e-${uid()}.webp`, memberId]);
    expect((await request.get(`/uye/foto/${photoId}`)).status()).toBe(401);
    await memberLogin(page, DEMO_MEMBER.phoneLocal, memberPassword());
    const r = await page.request.get(`/uye/foto/${photoId}`);
    expect(r.status()).toBe(404);
    expect(r.headers()["cache-control"]).toMatch(/private, no-store/);
    expect((await page.request.get("/uye/foto/..%2f..%2fetc")).status()).toBe(404);
    void MARK;
  });
});
