// QA-01: SEC-01 denetimindeki (docs/security/audit-2026-11.md) senaryoların regresyon testleri.
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { resetEnvCache } from "@/lib/env";
import { GET as mediaGET } from "@/app/media/[...key]/route";
import { POST as uploadPOST } from "@/app/(panel)/panel/api/media/route";
import { addProgressEntry } from "@/server/actions/member";
import { saveSettingsAction } from "@/server/actions/panel/settings";
import { createStaffAction, updateStaffAction } from "@/server/actions/panel/staff";
import { deleteMediaAction } from "@/server/actions/panel/media";
import { deleteMemberAction, createMemberAction } from "@/server/actions/panel/members";
import { savePostAction } from "@/server/actions/panel/posts";
import { todayKey } from "@/lib/time";
import { actAsAdmin, actAsMember, cleanupQa, createAdmin, createMember, form, uniquePhone, uid } from "../helpers/fixtures";
import { catchRedirect, resetRequest } from "../helpers/request-context";

let dir = "";
const prev = process.env.UPLOAD_DIR;
const KEY = `2026/11/${"f".repeat(32)}.mp4`;

beforeAll(async () => {
  await cleanupQa();
  dir = await mkdtemp(path.join(os.tmpdir(), "dg-qa-sec-"));
  process.env.UPLOAD_DIR = dir;
  resetEnvCache();
  await mkdir(path.join(dir, "public/2026/11"), { recursive: true });
  await writeFile(path.join(dir, "public", KEY), Buffer.alloc(1000, 1));
  await mkdir(path.join(dir, "private/2026/11"), { recursive: true });
  await writeFile(path.join(dir, "private/2026/11", `${"f".repeat(32)}.webp`), "gizli");
});
afterAll(async () => {
  process.env.UPLOAD_DIR = prev;
  resetEnvCache();
  await rm(dir, { recursive: true, force: true });
  await cleanupQa();
});
beforeEach(() => void resetRequest());

describe("1) STAFF → OWNER eylemleri reddedilir, DB değişmez", () => {
  it("saveSettings / createStaff / updateStaff / deleteMedia / deleteMember", async () => {
    const staff = await createAdmin("STAFF");
    const owner = await createAdmin("OWNER", { totp: true });
    const member = await createMember();
    const m = await db.media.create({ data: { kind: "IMAGE", storageKey: `2026/11/${uid()}${"e".repeat(20)}.webp`.slice(0, 50), originalName: "x", mimeType: "image/webp", sizeBytes: 1 } });
    const before = await db.siteSettings.findUniqueOrThrow({ where: { id: "singleton" } });
    await actAsAdmin(staff.id);
    const denied = { redirect: "/panel?yetki=yok" };
    expect(await catchRedirect(() => saveSettingsAction(null, form({ heroTitle: "X", heroSubtitle: "Y", address: "Z", referralRewardText: "a", referralFriendText: "b" })))).toEqual(denied);
    expect(await catchRedirect(() => createStaffAction(null, form({ name: "QA X", email: `x-${uid()}@qa.example.com`, role: "STAFF", password: "Cok-Uzun-Sifre-12" })))).toEqual(denied);
    // Kendini OWNER'a yükseltme denemesi
    expect(await catchRedirect(() => updateStaffAction(null, form({ id: staff.id, name: "QA STAFF", role: "OWNER", isActive: "on" })))).toEqual(denied);
    // OWNER'ı pasifleştirme denemesi
    expect(await catchRedirect(() => updateStaffAction(null, form({ id: owner.id, name: "x", role: "STAFF" })))).toEqual(denied);
    expect(await catchRedirect(() => deleteMediaAction(null, form({ id: m.id })))).toEqual(denied);
    expect(await catchRedirect(() => deleteMemberAction(form({ id: member.id })))).toEqual(denied);

    expect((await db.adminUser.findUniqueOrThrow({ where: { id: staff.id } })).role).toBe("STAFF");
    expect(await db.adminUser.findUniqueOrThrow({ where: { id: owner.id } })).toMatchObject({ role: "OWNER", isActive: true });
    expect(await db.media.count({ where: { id: m.id } })).toBe(1);
    expect(await db.member.count({ where: { id: member.id } })).toBe(1);
    expect((await db.siteSettings.findUniqueOrThrow({ where: { id: "singleton" } })).updatedAt).toEqual(before.updatedAt);
    await db.media.delete({ where: { id: m.id } });
  });
});

describe("2) oturumsuz ve ÜYE çereziyle panel eylemleri → /panel/giris", () => {
  it("üye oturumu panel yetkisi vermez", async () => {
    const m = await createMember();
    await actAsMember(m.id);
    for (const c of <(() => Promise<unknown>)[]>[
      () => createMemberAction(null, form({ firstName: "QA", lastName: "X", phone: uniquePhone() })),
      () => savePostAction(null, form({ title: "QA", excerpt: "x", body: "x" })),
      () => deleteMemberAction(form({ id: m.id })),
    ]) expect(await catchRedirect(c)).toEqual({ redirect: "/panel/giris" });
    const r = await uploadPOST(new Request("http://localhost:3000/panel/api/media", { method: "POST", body: "x", headers: { origin: "http://localhost:3000", host: "localhost:3000" } }));
    expect(r.status).toBe(401);
  });
});

const upload = (body: Uint8Array, qs = "name=x") =>
  uploadPOST(new Request(`http://localhost:3000/panel/api/media?${qs}`, { method: "POST", body: body as unknown as BodyInit, headers: { origin: "http://localhost:3000", host: "localhost:3000" } }));

describe("4) /panel/api/media", () => {
  it("SVG / HTML → 415; MP4 kabul → /media'dan video/mp4 + nosniff ile sunulur", async () => {
    const staff = await createAdmin("STAFF");
    await actAsAdmin(staff.id);
    expect((await upload(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>'.padEnd(100)), "name=a.svg")).status).toBe(415);
    expect((await upload(new TextEncoder().encode("<html><body>hi</body></html>".padEnd(100)), "name=a.html")).status).toBe(415);
    const mp4 = new Uint8Array(Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.from([0, 0, 2, 0]), Buffer.from("isomiso2"), Buffer.alloc(500)]));
    const r = await upload(mp4, "name=video.mp4");
    expect(r.status).toBe(201);
    const { media } = (await r.json()) as { media: { id: string; url: string; mimeType: string } };
    expect(media.mimeType).toBe("video/mp4");
    const key = media.url.replace(/^\/media\//, "").split("/");
    const served = await mediaGET(new Request(`http://localhost${media.url}`), { params: Promise.resolve({ key }) });
    expect(served.status).toBe(200);
    expect(served.headers.get("content-type")).toBe("video/mp4");
    expect(served.headers.get("x-content-type-options")).toBe("nosniff");
    await db.media.delete({ where: { id: media.id } });
  });
});

const getMedia = (key: string[], range?: string) =>
  mediaGET(new Request(`http://localhost/media/${key.join("/")}`, { headers: range ? { range } : {} }), { params: Promise.resolve({ key }) });

describe("5) /media yol geçişi ve Range", () => {
  it("..%2f, %2e%2e, özel anahtar → 404", async () => {
    for (const key of [["..%2fprivate%2f2026%2f11%2f" + "f".repeat(32) + ".webp"], ["%2e%2e", "private", "2026", "11", "f".repeat(32) + ".webp"], ["..", "private", "2026", "11", "f".repeat(32) + ".webp"], ["private", "2026", "11", "f".repeat(32) + ".webp"]]) {
      const r = await getMedia(key);
      expect([400, 404]).toContain(r.status);
      expect(await r.text()).not.toContain("gizli");
    }
  });
  it.each(["bytes=-0", "bytes=5-2", "bytes=0-1,3-4", "bytes=abc", "bytes=1000-"])("%s → 416", async (range) => {
    expect((await getMedia(KEY.split("/"), range)).status).toBe(416);
  });
  it("bytes=0-0 → 206 + 1 bayt", async () => {
    const r = await getMedia(KEY.split("/"), "bytes=0-0");
    expect(r.status).toBe(206);
    expect(r.headers.get("content-range")).toBe("bytes 0-0/1000");
    expect((await r.arrayBuffer()).byteLength).toBe(1);
  });
});

async function jpegOfSize(bytes: number) {
  const base = await sharp({ create: { width: 1200, height: 900, channels: 3, background: "#334455" } }).jpeg().toBuffer();
  // JPEG sonrasına dolgu: sharp dosyayı yine geçerli JPEG olarak okur (EOI sonrası veri yok sayılır)
  return Buffer.concat([base, Buffer.alloc(Math.max(0, bytes - base.length), 0)]);
}

describe("9) üye fotoğrafı boyut sınırı (action seviyesi; 10 MB gövde reddi e2e'de)", () => {
  it("≈7 MB kabul, 8–9 MB arası 'en fazla 8 MB' hatası", async () => {
    const m = await createMember();
    await actAsMember(m.id);
    const ok = new File([new Uint8Array(await jpegOfSize(7 * 1024 * 1024))], "7mb.jpg", { type: "image/jpeg" });
    expect(await addProgressEntry(null, form({ recordedOn: todayKey(), weightKg: "80", photo: ok }))).toMatchObject({ ok: true });
    const big = new File([new Uint8Array(await jpegOfSize(8.5 * 1024 * 1024))], "8_5mb.jpg", { type: "image/jpeg" });
    const r = await addProgressEntry(null, form({ recordedOn: todayKey(), weightKg: "80", photo: big }));
    expect(r).toMatchObject({ ok: false });
    expect(r?.fieldErrors?.photo?.[0] ?? r?.message).toMatch(/8 MB/);
  });

  // A-02 düzeltmesi Backend'de bekliyor: 40 MP üstü görsel reddedilmeli (decompression bomb).
  // FIXME (vitest: it.skip ≈ test.fixme)
  it.skip("40 MP üstü (7700×7700) PNG üye fotoğrafı reddedilir", async () => {
    const m = await createMember();
    await actAsMember(m.id);
    const png = await sharp({ create: { width: 7700, height: 7700, channels: 3, background: "#000" } }).png().toBuffer();
    const r = await addProgressEntry(null, form({ recordedOn: todayKey(), weightKg: "80", photo: new File([new Uint8Array(png)], "bomb.png", { type: "image/png" }) }));
    expect(r).toMatchObject({ ok: false });
  });
});

describe("A-11) \"use cache\" fonksiyonları argümanları kendi içinde doğrular", () => {
  // Backend düzeltmesi bekleniyor: getReferrerCached / getScheduleCached doğrudan çağrıldığında da regex/aralık kontrolü.
  it.skip("getScheduleCached geçersiz argümanla Prisma hatası fırlatmaz, boş döner", async () => {
    const mod = (await import("@/server/queries/public")) as Record<string, unknown>;
    const fn = mod.getScheduleCached as ((a: unknown, b: unknown) => Promise<unknown>) | undefined;
    expect(typeof fn).toBe("function");
    await expect(fn!("not-a-date", { evil: 1 })).resolves.toEqual([]);
  });
});
