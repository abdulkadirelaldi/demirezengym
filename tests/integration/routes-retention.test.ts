// QA-01: route handler'lar (/media, /panel/api/media) ve KVKK saklama betiği.
import { mkdtemp, rm, writeFile, mkdir, utimes } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { resetEnvCache } from "@/lib/env";
import { GET as mediaGET, HEAD as mediaHEAD } from "@/app/media/[...key]/route";
import { POST as uploadPOST, GET as uploadGET } from "@/app/(panel)/panel/api/media/route";
import { runRetention } from "@/server/retention";
import { actAsAdmin, cleanupQa, createAdmin, createMember, uniquePhone, uid } from "../helpers/fixtures";
import { resetRequest } from "../helpers/request-context";

let dir = "";
const prev = process.env.UPLOAD_DIR;
const KEY = `2026/11/${"c".repeat(32)}.mp4`;
const VIDEO = Buffer.alloc(10_000, 7);

beforeAll(async () => {
  await cleanupQa();
  dir = await mkdtemp(path.join(os.tmpdir(), "dg-qa-routes-"));
  process.env.UPLOAD_DIR = dir;
  resetEnvCache();
  await mkdir(path.join(dir, "public/2026/11"), { recursive: true });
  await writeFile(path.join(dir, "public", KEY), VIDEO);
  await mkdir(path.join(dir, "private"), { recursive: true });
  await writeFile(path.join(dir, "private", "secret.txt"), "gizli");
});
afterAll(async () => {
  process.env.UPLOAD_DIR = prev;
  resetEnvCache();
  await rm(dir, { recursive: true, force: true });
  await cleanupQa();
});
beforeEach(() => void resetRequest());

const media = (key: string[], headers: Record<string, string> = {}, method = "GET") =>
  (method === "HEAD" ? mediaHEAD : mediaGET)(new Request(`http://localhost/media/${key.join("/")}`, { headers, method }), { params: Promise.resolve({ key }) });

describe("/media/[...key]", () => {
  it("200 + immutable önbellek + nosniff", async () => {
    const r = await media(KEY.split("/"));
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(r.headers.get("x-content-type-options")).toBe("nosniff");
    expect(r.headers.get("content-type")).toBe("video/mp4");
    expect(r.headers.get("accept-ranges")).toBe("bytes");
    expect(Buffer.from(await r.arrayBuffer()).length).toBe(VIDEO.length);
  });

  it("Range → 206 ve doğru Content-Range; son N bayt; geçersiz aralık 416; HEAD gövdesiz", async () => {
    const r = await media(KEY.split("/"), { range: "bytes=0-99" });
    expect(r.status).toBe(206);
    expect(r.headers.get("content-range")).toBe(`bytes 0-99/${VIDEO.length}`);
    expect((await r.arrayBuffer()).byteLength).toBe(100);
    const tail = await media(KEY.split("/"), { range: "bytes=-10" });
    expect(tail.status).toBe(206);
    expect(tail.headers.get("content-range")).toBe(`bytes ${VIDEO.length - 10}-${VIDEO.length - 1}/${VIDEO.length}`);
    const open = await media(KEY.split("/"), { range: "bytes=9990-" });
    expect((await open.arrayBuffer()).byteLength).toBe(10);
    expect((await media(KEY.split("/"), { range: "bytes=20000-" })).status).toBe(416);
    expect((await media(KEY.split("/"), { range: "bytes=5-2" })).status).toBe(416);
    expect((await media(KEY.split("/"), { range: "items=0-1" })).status).toBe(416);
    const h = await media(KEY.split("/"), {}, "HEAD");
    expect(h.status).toBe(200);
    expect(h.body).toBeNull();
  });

  it.each([
    [["..", "private", "secret.txt"]],
    [["..", "..", "etc", "passwd"]],
    [["2026", "11", "..", "..", "..", "private", "secret.txt"]],
    [["..%2fprivate%2fsecret.txt"]],
    [["%2e%2e", "private", "secret.txt"]],
    [["2026", "11", `${"c".repeat(32)}.mp4%00.txt`]],
    [["2026", "11", `${"c".repeat(32)}.svg`]],
    [["2026", "11", `${"d".repeat(32)}.mp4`]],
    [[]],
  ])("yol geçişi / geçersiz anahtar 404: %j", async (key) => {
    const r = await media(key);
    expect(r.status).toBe(404);
    expect(await r.text()).not.toContain("gizli");
  });
});

const upload = (body: Buffer | Uint8Array | null, headers: Record<string, string> = { origin: "http://localhost:3000" }, qs = "name=test.jpg&alt=QA") =>
  uploadPOST(new Request(`http://localhost:3000/panel/api/media?${qs}`, { method: "POST", body: body as unknown as BodyInit, headers: { host: "localhost:3000", ...headers }, duplex: "half" } as RequestInit));

describe("/panel/api/media (yükleme)", () => {
  it("oturumsuz → 401; yanlış Origin → 403; Origin yok → 403", async () => {
    expect((await upload(Buffer.from("x"))).status).toBe(401);
    const staff = await createAdmin("STAFF");
    await actAsAdmin(staff.id);
    expect((await upload(Buffer.from("x"), { origin: "https://evil.com" })).status).toBe(403);
    expect((await upload(Buffer.from("x"), {})).status).toBe(403);
    expect((await uploadGET(new Request("http://localhost:3000/panel/api/media"))).status).toBe(200);
    resetRequest();
    expect((await uploadGET(new Request("http://localhost:3000/panel/api/media"))).status).toBe(401);
  });

  it("2FA kurmamış OWNER → 403", async () => {
    const owner = await createAdmin("OWNER");
    await actAsAdmin(owner.id);
    expect((await upload(Buffer.from("x"))).status).toBe(403);
  });

  it("SVG / HTML / boş dosya reddedilir; JPEG kabul edilir, dosya adı sunucuda üretilir", async () => {
    const staff = await createAdmin("STAFF");
    await actAsAdmin(staff.id);
    const svg = await upload(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>'.padEnd(100)), undefined, "name=x.svg");
    expect(svg.status).toBeGreaterThanOrEqual(400);
    expect(svg.status).toBeLessThan(500);
    expect((await upload(Buffer.from("<!doctype html><script>alert(1)</script>".padEnd(100)), undefined, "name=x.jpg")).status).toBeGreaterThanOrEqual(400);
    expect((await upload(Buffer.alloc(0))).status).toBe(400);

    const jpg = await sharp({ create: { width: 800, height: 600, channels: 3, background: "#e01e22" } }).jpeg().toBuffer();
    const ok = await upload(jpg, undefined, `name=${encodeURIComponent("../../evil<script>.jpg")}&alt=QA`);
    expect(ok.status).toBe(201);
    const body = (await ok.json()) as { media: { id: string; url: string } };
    expect(body.media.url).toMatch(/^\/media\/\d{4}\/\d{2}\/[a-f0-9]{32}(_\d+)?\.webp$/);
    const row = await db.media.findUniqueOrThrow({ where: { id: body.media.id } });
    expect(row.originalName).not.toMatch(/\//);
    await db.media.delete({ where: { id: row.id } });
  });
});

describe("KVKK saklama betiği (runRetention)", () => {
  it("12 aydan eski dönüşmeyen adaylar silinir; dönüşmüş ve yeni adaylar kalır; süresi dolmuş oturum/token silinir", async () => {
    const now = new Date();
    const old = new Date(now.getTime() - 366 * 86400_000);
    const recent = new Date(now.getTime() - 300 * 86400_000);
    const m = await createMember();
    const mk = (fullName: string, createdAt: Date, extra: object = {}) =>
      db.lead.create({ data: { fullName, phone: uniquePhone(), source: "TRIAL", kvkkConsentAt: createdAt, createdAt, ...extra } });
    const t = uid();
    const oldLead = await mk(`QA Eski ${t}`, old);
    const oldLost = await mk(`QA Eski Kayıp ${t}`, old, { status: "LOST" });
    const recentLead = await mk(`QA Yeni ${t}`, recent);
    const converted = await mk(`QA Dönüşmüş ${t}`, old, { status: "CONVERTED", convertedMemberId: m.id });
    const reward = await db.referralReward.create({ data: { referrerId: m.id, leadId: oldLead.id } });
    await db.memberSession.create({ data: { memberId: m.id, tokenHash: `qa-${t}`, expiresAt: new Date(now.getTime() - 1000) } });
    // tmp yükleme artığı (6 saatten eski) silinir
    await mkdir(path.join(dir, "tmp"), { recursive: true });
    const tmpFile = path.join(dir, "tmp", "e".repeat(32));
    await writeFile(tmpFile, "x");
    const past = new Date(now.getTime() - 7 * 3600_000);
    await utimes(tmpFile, past, past);

    const r = await runRetention(db as never, now, { uploadDir: dir });
    expect(r.leads).toBeGreaterThanOrEqual(2);
    expect(r.tmpFiles).toBe(1);
    expect(await db.lead.count({ where: { id: { in: [oldLead.id, oldLost.id] } } })).toBe(0);
    expect(await db.referralReward.count({ where: { id: reward.id } })).toBe(0);
    expect(await db.lead.count({ where: { id: { in: [recentLead.id, converted.id] } } })).toBe(2);
    expect(await db.memberSession.count({ where: { tokenHash: `qa-${t}` } })).toBe(0);
    const log = await db.auditLog.findFirstOrThrow({ where: { action: "retention.run" }, orderBy: { createdAt: "desc" } });
    expect(JSON.stringify(log.meta)).not.toMatch(/QA |\+90/);
  });

  it("üye durumu üyelik tarihleriyle eşitlenir (bitmiş → EXPIRED, dondurulmuş → FROZEN)", async () => {
    const e = await createMember({ membership: "expired" });
    const f = await createMember({ membership: "frozen" });
    await runRetention(db as never);
    expect((await db.member.findUniqueOrThrow({ where: { id: e.id } })).status).toBe("EXPIRED");
    expect((await db.member.findUniqueOrThrow({ where: { id: f.id } })).status).toBe("FROZEN");
  });
});
