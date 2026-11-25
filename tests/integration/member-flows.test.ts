// QA-01: üye akışları — davet kabulü, token tek kullanım/süre, şifre sıfırlama, giriş kilidi, IDOR.
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MEMBER_SESSION_COOKIE } from "@/lib/auth/constants";
import { verifyPassword } from "@/lib/auth/password";
import { sha256Hex } from "@/lib/crypto";
import { db } from "@/lib/db";
import { resetEnvCache } from "@/lib/env";
import { issueMemberToken } from "@/lib/member-auth/tokens";
import { todayKey } from "@/lib/time";
import {
  acceptInvite, addProgressEntry, bookClass, cancelBooking, changeMemberPassword, deleteProgressEntry, memberLogin,
  memberLogout, requestPasswordReset, resetPassword, updateMemberProfile,
} from "@/server/actions/member";
import { getMemberBookings, getMemberDashboard, getMemberProgress } from "@/server/queries/member";
import { GET as photoGET } from "@/app/(uye)/uye/foto/[id]/route";
import { MEMBER_PASSWORD, actAsAdmin, actAsMember, cleanupQa, createAdmin, createMember, createSession, form } from "../helpers/fixtures";
import { catchRedirect, ctx, getCookie, resetRequest } from "../helpers/request-context";

const NEW_PW = "Yeni-Guclu-Sifre-77";
let uploadDir = "";
const prevUpload = process.env.UPLOAD_DIR;

beforeAll(async () => {
  await cleanupQa();
  uploadDir = await mkdtemp(path.join(os.tmpdir(), "dg-qa-uploads-"));
  process.env.UPLOAD_DIR = uploadDir;
  resetEnvCache();
});
afterAll(async () => {
  await cleanupQa();
  process.env.UPLOAD_DIR = prevUpload;
  resetEnvCache();
  await rm(uploadDir, { recursive: true, force: true });
});
beforeEach(() => void resetRequest());

const inviteForm = (token: string, pw = NEW_PW, extra: Record<string, string> = {}) =>
  form({ token, password: pw, passwordConfirm: pw, kvkkConsent: "on", ...extra });

describe("davet kabulü", () => {
  it("geçerli davet → şifre belirlenir, ACTIVE olur, oturum açılır, /uye'ye yönlenir; token TEK kullanımlık", async () => {
    const m = await createMember({ status: "INVITED" });
    const { token } = await issueMemberToken(m.id, "INVITE");
    const r = await catchRedirect(() => acceptInvite(null, inviteForm(token)));
    expect(r).toEqual({ redirect: "/uye" });
    expect(getCookie(MEMBER_SESSION_COOKIE)).toBeTruthy();
    const after = await db.member.findUniqueOrThrow({ where: { id: m.id } });
    expect(after.status).toBe("ACTIVE");
    expect(after.kvkkConsentAt).toBeInstanceOf(Date);
    expect(await verifyPassword(NEW_PW, after.passwordHash)).toBe(true);
    // DB'de ham token yok, yalnızca SHA-256
    expect(await db.memberToken.count({ where: { tokenHash: token } })).toBe(0);
    expect(await db.memberToken.count({ where: { tokenHash: sha256Hex(token) } })).toBe(1);

    resetRequest();
    const again = await catchRedirect(() => acceptInvite(null, inviteForm(token, "Baska-Sifre-9988")));
    expect(again).toMatchObject({ value: { ok: false, message: expect.stringMatching(/süresi dolmuş|kullanılmış/) } });
    expect(await verifyPassword(NEW_PW, (await db.member.findUniqueOrThrow({ where: { id: m.id } })).passwordHash)).toBe(true);
  });

  it("aynı token'la eşzamanlı iki kabul → yalnızca biri başarılı", async () => {
    const m = await createMember({ status: "INVITED" });
    const { token } = await issueMemberToken(m.id, "INVITE");
    const rs = await Promise.all([catchRedirect(() => acceptInvite(null, inviteForm(token))), catchRedirect(() => acceptInvite(null, inviteForm(token)))]);
    expect(rs.filter((r) => "redirect" in r)).toHaveLength(1);
  });

  it("süresi dolmuş davet reddedilir", async () => {
    const m = await createMember({ status: "INVITED" });
    const { token } = await issueMemberToken(m.id, "INVITE");
    await db.memberToken.updateMany({ where: { tokenHash: sha256Hex(token) }, data: { expiresAt: new Date(Date.now() - 1000) } });
    const r = await catchRedirect(() => acceptInvite(null, inviteForm(token)));
    expect(r).toMatchObject({ value: { ok: false } });
    expect((await db.member.findUniqueOrThrow({ where: { id: m.id } })).passwordHash).toBeNull();
  });

  it("yeni davet üretilince eski davet geçersiz olur; sıfırlama token'ı davet olarak kullanılamaz", async () => {
    const m = await createMember({ status: "INVITED" });
    const old = await issueMemberToken(m.id, "INVITE");
    await issueMemberToken(m.id, "INVITE");
    expect(await catchRedirect(() => acceptInvite(null, inviteForm(old.token)))).toMatchObject({ value: { ok: false } });
    const reset = await issueMemberToken(m.id, "PASSWORD_RESET");
    expect(await catchRedirect(() => acceptInvite(null, inviteForm(reset.token)))).toMatchObject({ value: { ok: false } });
  });

  it("kapalı (DISABLED) hesap daveti kabul edemez; zayıf şifre ve rızasız kabul reddedilir", async () => {
    const d = await createMember({ status: "DISABLED" });
    const t = await issueMemberToken(d.id, "INVITE");
    expect(await catchRedirect(() => acceptInvite(null, inviteForm(t.token)))).toMatchObject({ value: { ok: false } });
    const m = await createMember({ status: "INVITED" });
    const t2 = await issueMemberToken(m.id, "INVITE");
    expect(await catchRedirect(() => acceptInvite(null, inviteForm(t2.token, "12345678")))).toMatchObject({ value: { ok: false, fieldErrors: { password: expect.any(Array) } } });
    const noConsent = form({ token: t2.token, password: NEW_PW, passwordConfirm: NEW_PW });
    expect(await catchRedirect(() => acceptInvite(null, noConsent))).toMatchObject({ value: { ok: false, fieldErrors: { kvkkConsent: expect.any(Array) } } });
  });
});

describe("şifre sıfırlama", () => {
  it("sıfırlama tüm oturumları kapatır, yeni oturum açar; token tek kullanımlık", async () => {
    const m = await createMember();
    await actAsMember(m.id);
    await actAsMember(m.id);
    expect(await db.memberSession.count({ where: { memberId: m.id } })).toBe(2);
    resetRequest();
    const { token } = await issueMemberToken(m.id, "PASSWORD_RESET");
    const r = await catchRedirect(() => resetPassword(null, form({ token, password: NEW_PW, passwordConfirm: NEW_PW })));
    expect(r).toEqual({ redirect: "/uye" });
    expect(await db.memberSession.count({ where: { memberId: m.id } })).toBe(1);
    resetRequest();
    expect(await catchRedirect(() => resetPassword(null, form({ token, password: "Ucuncu-Sifre-55", passwordConfirm: "Ucuncu-Sifre-55" })))).toMatchObject({ value: { ok: false } });
  });

  it("sıfırlama token'ı 1 saat sonra geçersiz", async () => {
    const m = await createMember();
    const { token, expiresAt } = await issueMemberToken(m.id, "PASSWORD_RESET");
    expect(expiresAt.getTime() - Date.now()).toBeLessThanOrEqual(60 * 60 * 1000 + 1000);
    await db.memberToken.updateMany({ where: { tokenHash: sha256Hex(token) }, data: { expiresAt: new Date(Date.now() - 1) } });
    expect(await catchRedirect(() => resetPassword(null, form({ token, password: NEW_PW, passwordConfirm: NEW_PW })))).toMatchObject({ value: { ok: false } });
  });

  it("sıfırlama isteği: kayıtlı/kayıtsız her kimlikte AYNI genel mesaj (numaralandırma yok)", async () => {
    const m = await createMember();
    await db.member.update({ where: { id: m.id }, data: { email: `qa-${m.id}@qa.example.com` } });
    const a = await requestPasswordReset(null, form({ identifier: m.phone }));
    // Arama + token + e-posta after() içinde (A-03); resetRequest() kuyruğu boşaltmadan önce bitmesini bekle.
    await Promise.all(ctx.afterTasks);
    resetRequest();
    const b = await requestPasswordReset(null, form({ identifier: "+905549999999" }));
    resetRequest();
    const c = await requestPasswordReset(null, form({ identifier: "yok@qa.example.com" }));
    expect(a).toEqual(b);
    expect(b).toEqual(c);
    expect(await db.memberToken.count({ where: { memberId: m.id, purpose: "PASSWORD_RESET" } })).toBe(1);
  });
});

describe("giriş", () => {
  it("doğru telefon (farklı yazımlarla) + şifre → oturum; next yalnızca /uye altı", async () => {
    const m = await createMember();
    const local = `0${m.phone.slice(3, 6)} ${m.phone.slice(6, 9)} ${m.phone.slice(9, 11)} ${m.phone.slice(11)}`;
    expect(await catchRedirect(() => memberLogin(null, form({ phone: local, password: MEMBER_PASSWORD, next: "/uye/dersler" })))).toEqual({ redirect: "/uye/dersler" });
    resetRequest();
    expect(await catchRedirect(() => memberLogin(null, form({ phone: m.phone, password: MEMBER_PASSWORD, next: "//evil.com" })))).toEqual({ redirect: "/uye" });
    resetRequest();
    expect(await catchRedirect(() => memberLogin(null, form({ phone: m.phone, password: MEMBER_PASSWORD, next: "https://evil.com/uye" })))).toEqual({ redirect: "/uye" });
    resetRequest();
    expect(await catchRedirect(() => memberLogin(null, form({ phone: m.phone, password: MEMBER_PASSWORD, next: "/panel" })))).toEqual({ redirect: "/uye" });
  });

  it("5 hatalı denemede 15 dk kilit; kilitliyken doğru şifre de reddedilir; mesaj genel", async () => {
    const m = await createMember();
    const msgs = new Set<string>();
    for (let i = 0; i < 5; i++) {
      const r = await catchRedirect(() => memberLogin(null, form({ phone: m.phone, password: `yanlis-${i}-sifre` })));
      expect("value" in r && r.value?.ok).toBe(false);
      if ("value" in r) msgs.add(r.value!.message!);
    }
    const locked = await db.member.findUniqueOrThrow({ where: { id: m.id } });
    expect(locked.lockedUntil!.getTime()).toBeGreaterThan(Date.now() + 14 * 60_000);
    expect(locked.lockedUntil!.getTime()).toBeLessThanOrEqual(Date.now() + 15 * 60_000 + 1000);
    const r = await catchRedirect(() => memberLogin(null, form({ phone: m.phone, password: MEMBER_PASSWORD })));
    expect(r).toMatchObject({ value: { ok: false } });
    // Bilinmeyen numara ile aynı mesaj
    const unknown = await catchRedirect(() => memberLogin(null, form({ phone: "+905549999998", password: "herhangi-sifre" })));
    if ("value" in unknown) msgs.add(unknown.value!.message!);
    if ("value" in r) msgs.add(r.value!.message!);
    expect(msgs.size).toBe(1);
  });

  it("davetli (şifresiz) ve kapalı hesap giriş yapamaz", async () => {
    const inv = await createMember({ status: "INVITED" });
    const dis = await createMember({ status: "DISABLED" });
    for (const m of [inv, dis]) {
      resetRequest();
      expect(await catchRedirect(() => memberLogin(null, form({ phone: m.phone, password: MEMBER_PASSWORD })))).toMatchObject({ value: { ok: false } });
    }
  });

  it("oturum sabitleme: giriş önceki çerezin oturumunu siler; çıkış oturumu DB'den siler", async () => {
    const m = await createMember();
    const old = await actAsMember(m.id);
    await catchRedirect(() => memberLogin(null, form({ phone: m.phone, password: MEMBER_PASSWORD })));
    expect(await db.memberSession.count({ where: { tokenHash: sha256Hex(old) } })).toBe(0);
    const current = getCookie(MEMBER_SESSION_COOKIE)!;
    expect(current).not.toBe(old);
    expect(await catchRedirect(() => memberLogout())).toEqual({ redirect: "/uye/giris" });
    expect(await db.memberSession.count({ where: { tokenHash: sha256Hex(current) } })).toBe(0);
  });

  it("şifre değiştirme diğer oturumları kapatır, mevcut oturumu korur", async () => {
    const m = await createMember();
    await actAsMember(m.id);
    const mine = await actAsMember(m.id);
    const r = await changeMemberPassword(null, form({ currentPassword: MEMBER_PASSWORD, password: NEW_PW, passwordConfirm: NEW_PW }));
    expect(r).toMatchObject({ ok: true });
    const left = await db.memberSession.findMany({ where: { memberId: m.id } });
    expect(left.map((s) => s.tokenHash)).toEqual([sha256Hex(mine)]);
  });
});

describe("oturumsuz çağrılar", () => {
  it("her korumalı üye action'ı /uye/giris'e yönlendirir", async () => {
    const calls = [
      () => addProgressEntry(null, form({ recordedOn: todayKey(), weightKg: "80" })),
      () => deleteProgressEntry("abc"),
      () => bookClass("abc"),
      () => cancelBooking("abc"),
      () => updateMemberProfile(null, form({ email: "" })),
      () => changeMemberPassword(null, form({})),
      () => getMemberDashboard(),
      () => getMemberProgress(),
      () => getMemberBookings(),
    ];
    for (const c of calls) expect(await catchRedirect(c as () => Promise<unknown>)).toEqual({ redirect: "/uye/giris" });
  });

  it("sahte / süresi dolmuş çerez geçersiz", async () => {
    resetRequest();
    ctx.cookies.set(MEMBER_SESSION_COOKIE, { name: MEMBER_SESSION_COOKIE, value: "sahte-token" });
    expect(await catchRedirect(() => getMemberDashboard())).toEqual({ redirect: "/uye/giris" });
    const m = await createMember();
    const t = await actAsMember(m.id);
    await db.memberSession.updateMany({ where: { tokenHash: sha256Hex(t) }, data: { expiresAt: new Date(Date.now() - 1) } });
    expect(await catchRedirect(() => getMemberDashboard())).toEqual({ redirect: "/uye/giris" });
  });
});

async function jpeg(sizeKb = 50) {
  return sharp({ create: { width: 400, height: 300, channels: 3, background: "#123456" } })
    .withMetadata({ exif: { IFD0: { Artist: "gizli-kisi" } } })
    .jpeg()
    .toBuffer()
    .then((b) => (b.length < sizeKb * 1024 ? Buffer.concat([b, Buffer.alloc(sizeKb * 1024 - b.length)]) : b));
}

describe("IDOR: üye A, üye B'nin verisine erişemez", () => {
  it("ilerleme kaydı + özel foto: B silemez, B göremez (404), sahibi görür, personel görür", async () => {
    const a = await createMember();
    const b = await createMember();
    await actAsMember(a.id);
    const file = new File([new Uint8Array(await jpeg())], "ben.jpg", { type: "image/jpeg" });
    const r = await addProgressEntry(null, form({ recordedOn: todayKey(), weightKg: "80,5", photo: file }));
    expect(r).toMatchObject({ ok: true });
    const entry = await db.progressEntry.findFirstOrThrow({ where: { memberId: a.id }, include: { photo: true } });
    expect(Number(entry.weightKg)).toBe(80.5);
    expect(entry.photo).toBeTruthy();
    const photoId = entry.photoId!;
    const req = () => new Request(`http://localhost/uye/foto/${photoId}`);
    const params = { params: Promise.resolve({ id: photoId }) };

    // Sahibi görür, no-store, EXIF yok
    const own = await photoGET(req(), params);
    expect(own.status).toBe(200);
    expect(own.headers.get("cache-control")).toMatch(/private, no-store/);
    const ownBuf = Buffer.from(await own.arrayBuffer());
    expect((await sharp(ownBuf).metadata()).exif).toBeUndefined();

    // B
    resetRequest();
    await actAsMember(b.id);
    expect((await photoGET(req(), params)).status).toBe(404);
    expect(await deleteProgressEntry(entry.id)).toMatchObject({ ok: false });
    expect(await db.progressEntry.count({ where: { id: entry.id } })).toBe(1);
    // B'nin listesinde A'nın kaydı yok
    expect((await getMemberProgress()).some((p) => p.id === entry.id)).toBe(false);

    // Oturumsuz → 401
    resetRequest();
    expect((await photoGET(req(), params)).status).toBe(401);

    // Personel görür
    const staff = await createAdmin("STAFF");
    await actAsAdmin(staff.id);
    expect((await photoGET(req(), params)).status).toBe(200);

    // Sahibi silebilir; dosya diskten de silinir
    resetRequest();
    await actAsMember(a.id);
    expect(await deleteProgressEntry(entry.id)).toMatchObject({ ok: true });
    expect(await db.privateMedia.count({ where: { id: photoId } })).toBe(0);
  });

  it("personelin eklediği ölçümü üye silemez", async () => {
    const a = await createMember();
    const e = await db.progressEntry.create({ data: { memberId: a.id, recordedOn: new Date(), weightKg: 70, createdByAdmin: true } });
    await actAsMember(a.id);
    expect(await deleteProgressEntry(e.id)).toMatchObject({ ok: false });
  });

  it("B, A'nın rezervasyonunu iptal edemez", async () => {
    const a = await createMember();
    const b = await createMember();
    const { session } = await createSession();
    await actAsMember(a.id);
    expect(await bookClass(session.id)).toMatchObject({ ok: true });
    const booking = await db.classBooking.findFirstOrThrow({ where: { sessionId: session.id, memberId: a.id } });
    resetRequest();
    await actAsMember(b.id);
    expect(await cancelBooking(booking.id)).toMatchObject({ ok: false });
    expect((await db.classBooking.findUniqueOrThrow({ where: { id: booking.id } })).status).toBe("BOOKED");
    expect((await getMemberBookings()).upcoming.length).toBe(0);
  });

  it("profil güncelleme yalnızca kendi kaydını değiştirir; başkasının e-postası alınamaz", async () => {
    const a = await createMember();
    const b = await createMember();
    await db.member.update({ where: { id: b.id }, data: { email: `b-${b.id}@qa.example.com` } });
    await actAsMember(a.id);
    // Gizli "id"/"memberId" alanı yok sayılmalı
    const r = await updateMemberProfile(null, form({ email: `a-${a.id}@qa.example.com`, goals: "Kuvvet", id: b.id, memberId: b.id }));
    expect(r).toMatchObject({ ok: true });
    expect((await db.member.findUniqueOrThrow({ where: { id: b.id } })).goals).toBeNull();
    const dup = await updateMemberProfile(null, form({ email: `b-${b.id}@qa.example.com` }));
    expect(dup).toMatchObject({ ok: false });
  });
});

describe("üye fotoğrafı yükleme", () => {
  it("SVG / HTML 'jpg' uzantılı dosya reddedilir; 8 MB üstü reddedilir", async () => {
    const a = await createMember();
    await actAsMember(a.id);
    const svg = new File(['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'.padEnd(200)], "x.jpg", { type: "image/jpeg" });
    expect(await addProgressEntry(null, form({ recordedOn: todayKey(), weightKg: "80", photo: svg }))).toMatchObject({ ok: false, fieldErrors: { photo: expect.any(Array) } });
    const big = new File([new Uint8Array(await jpeg(8 * 1024 + 100))], "big.jpg", { type: "image/jpeg" });
    expect(await addProgressEntry(null, form({ recordedOn: todayKey(), weightKg: "80", photo: big }))).toMatchObject({ ok: false });
    expect(await db.progressEntry.count({ where: { memberId: a.id } })).toBe(0);
  });
});
