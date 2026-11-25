// QA-01: panel eylemleri — oturumsuz red, STAFF ile OWNER'a özel eylem reddi, 2FA zorunluluğu,
// giriş + gerçek TOTP (otpauth), aday → üye dönüşümü (ödül EARNED), önbellek geçersizleme.
import { TOTP, Secret } from "otpauth";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ADMIN_PENDING_COOKIE, ADMIN_SESSION_COOKIE } from "@/lib/auth/constants";
import { encryptTotpSecret } from "@/lib/auth/two-factor";
import { generateTotpSecret } from "@/lib/auth/totp";
import { db } from "@/lib/db";
import { adminLoginAction, verifyTwoFactorAction } from "@/server/actions/panel/auth";
import { saveServiceAction, deleteContentAction } from "@/server/actions/panel/content";
import { convertLeadAction, createMemberAction, deleteMemberAction, issueInviteAction } from "@/server/actions/panel/members";
import { deleteMediaAction } from "@/server/actions/panel/media";
import { markRewardGivenAction } from "@/server/actions/panel/referrals";
import { savePostAction } from "@/server/actions/panel/posts";
import { saveSettingsAction } from "@/server/actions/panel/settings";
import { createStaffAction, resetStaffTwoFactorAction } from "@/server/actions/panel/staff";
import { requestTrial } from "@/server/actions/public";
import { getPostBySlug } from "@/server/queries/public";
import { actAsAdmin, cleanupQa, createAdmin, createMember, form, uniquePhone, uid } from "../helpers/fixtures";
import { catchRedirect, ctx, getCookie, resetRequest } from "../helpers/request-context";

const PW = "Qa-Panel-Sifre-123";
const settingsForm = (heroTitle: string) =>
  form({ heroTitle, heroSubtitle: "Alt başlık", address: "Körfez, Atakum", referralRewardText: "1 ay ücretsiz", referralFriendText: "Deneme günü", referralEnabled: "on" });

// saveSettingsAction tüm satırı yazar → test sonunda TÜM ayar satırı geri yüklenir (test DB'yi kalıcı değiştirmesin).
let original: Awaited<ReturnType<typeof db.siteSettings.findUnique>> = null;
beforeAll(async () => {
  await cleanupQa();
  original = await db.siteSettings.findUnique({ where: { id: "singleton" } });
});
afterAll(async () => {
  if (original) {
    const { id, updatedAt, heroStats, openingHours, ...rest } = original;
    void updatedAt;
    await db.siteSettings.update({
      where: { id },
      data: { ...rest, heroStats: heroStats ?? undefined, openingHours: openingHours ?? undefined },
    });
  }
  await cleanupQa();
});
beforeEach(() => void resetRequest());

describe("oturumsuz panel eylemleri", () => {
  it("her eylem /panel/giris'e yönlendirir ve yan etki yok", async () => {
    const before = await db.member.count();
    const calls: (() => Promise<unknown>)[] = [
      () => createMemberAction(null, form({ firstName: "QA", lastName: "X", phone: uniquePhone() })),
      () => saveSettingsAction(null, settingsForm("HACK")),
      () => savePostAction(null, form({ title: "QA", excerpt: "x", body: "x", isPublished: "on" })),
      () => saveServiceAction(null, form({ title: "QA", summary: "x", body: "x" })),
      () => deleteMemberAction(form({ id: "abc" })),
      () => deleteMediaAction(null, form({ id: "abc" })),
      () => markRewardGivenAction(form({ id: "abc" })),
      () => issueInviteAction(null, form({ memberId: "abc" })),
      () => createStaffAction(null, form({ name: "x", email: "x@qa.example.com", role: "OWNER", password: "Cok-Uzun-Sifre-12" })),
    ];
    for (const c of calls) expect(await catchRedirect(c)).toEqual({ redirect: "/panel/giris" });
    expect(await db.member.count()).toBe(before);
    expect((await db.siteSettings.findUniqueOrThrow({ where: { id: "singleton" } })).heroTitle).not.toBe("HACK");
  });

  it("sahte oturum çerezi işe yaramaz", async () => {
    ctx.cookies.set(ADMIN_SESSION_COOKIE, { name: ADMIN_SESSION_COOKIE, value: "x".repeat(43) });
    expect(await catchRedirect(() => saveSettingsAction(null, settingsForm("HACK")))).toEqual({ redirect: "/panel/giris" });
  });

  it("pasif kullanıcının oturumu geçersiz", async () => {
    const s = await createAdmin("STAFF");
    await actAsAdmin(s.id);
    await db.adminUser.update({ where: { id: s.id }, data: { isActive: false } });
    expect(await catchRedirect(() => markRewardGivenAction(form({ id: "abc" })))).toEqual({ redirect: "/panel/giris" });
  });
});

describe("STAFF yetkileri", () => {
  it("OWNER'a özel eylemler reddedilir (ayarlar, personel, medya silme, üye silme, 2FA sıfırlama) ve yan etki yok", async () => {
    const staff = await createAdmin("STAFF");
    const owner = await createAdmin("OWNER", { totp: true });
    const victim = await createMember();
    const media = await db.media.create({ data: { kind: "IMAGE", storageKey: `2026/11/${"b".repeat(26)}${uid().slice(-6)}.webp`, originalName: "x", mimeType: "image/webp", sizeBytes: 1 } });
    await actAsAdmin(staff.id);
    const denied = { redirect: "/panel?yetki=yok" };
    expect(await catchRedirect(() => saveSettingsAction(null, settingsForm("STAFF-HACK")))).toEqual(denied);
    expect(await catchRedirect(() => createStaffAction(null, form({ name: "QA Kötü", email: `evil-${uid()}@qa.example.com`, role: "OWNER", password: "Cok-Uzun-Sifre-12" })))).toEqual(denied);
    expect(await catchRedirect(() => deleteMediaAction(null, form({ id: media.id })))).toEqual(denied);
    expect(await catchRedirect(() => deleteMemberAction(form({ id: victim.id })))).toEqual(denied);
    expect(await catchRedirect(() => resetStaffTwoFactorAction(form({ id: owner.id })))).toEqual(denied);

    expect((await db.siteSettings.findUniqueOrThrow({ where: { id: "singleton" } })).heroTitle).not.toBe("STAFF-HACK");
    expect(await db.adminUser.count({ where: { name: "QA Kötü" } })).toBe(0);
    expect(await db.media.count({ where: { id: media.id } })).toBe(1);
    expect(await db.member.count({ where: { id: victim.id } })).toBe(1);
    expect((await db.adminUser.findUniqueOrThrow({ where: { id: owner.id } })).totpEnabledAt).not.toBeNull();
    await db.media.delete({ where: { id: media.id } });
  });

  it("STAFF günlük işleri yapabilir (üye oluştur → davet linki)", async () => {
    const staff = await createAdmin("STAFF");
    await actAsAdmin(staff.id);
    const phone = uniquePhone();
    const r = await createMemberAction(null, form({ firstName: "QA", lastName: "Yeni", phone }));
    expect(r).toMatchObject({ ok: true, data: { inviteUrl: expect.stringMatching(/\/uye\/davet\/[A-Za-z0-9_-]{40,}$/) } });
    expect((await db.member.findUniqueOrThrow({ where: { phone } })).status).toBe("INVITED");
  });
});

describe("OWNER 2FA zorunluluğu", () => {
  it("2FA kurmamış OWNER panel eylemi yapamaz → kurulum ekranına yönlendirilir", async () => {
    const owner = await createAdmin("OWNER");
    await actAsAdmin(owner.id);
    expect(await catchRedirect(() => saveSettingsAction(null, settingsForm("NO-2FA")))).toEqual({ redirect: "/panel/iki-asamali-kurulum" });
    expect(await catchRedirect(() => createMemberAction(null, form({ firstName: "QA", lastName: "X", phone: uniquePhone() })))).toEqual({ redirect: "/panel/iki-asamali-kurulum" });
  });

  it("şifre + gerçek TOTP ile giriş; kod tekrar kullanılamaz; yanlış kod reddedilir", async () => {
    const owner = await createAdmin("OWNER");
    const secret = generateTotpSecret();
    await db.adminUser.update({ where: { id: owner.id }, data: { totpSecretEnc: encryptTotpSecret(owner.id, secret), totpEnabledAt: new Date() } });
    const totp = new TOTP({ secret: Secret.fromBase32(secret), digits: 6, period: 30, algorithm: "SHA1" });

    const login = async () => catchRedirect(() => adminLoginAction(null, form({ email: owner.email, password: PW, next: "/panel/uyeler" })));
    expect(await login()).toEqual({ redirect: "/panel/giris/dogrulama" });
    expect(getCookie(ADMIN_SESSION_COOKIE)).toBeUndefined(); // 2. adım bitmeden oturum yok
    expect(getCookie(ADMIN_PENDING_COOKIE)).toBeTruthy();

    const wrong = await catchRedirect(() => verifyTwoFactorAction(null, form({ code: String((Number(totp.generate()) + 1) % 1_000_000).padStart(6, "0") })));
    expect(wrong).toMatchObject({ value: { ok: false } });

    const code = totp.generate();
    expect(await catchRedirect(() => verifyTwoFactorAction(null, form({ code })))).toEqual({ redirect: "/panel/uyeler" });
    expect(getCookie(ADMIN_SESSION_COOKIE)).toBeTruthy();

    // Aynı kodla ikinci giriş (replay) reddedilir
    resetRequest();
    expect(await login()).toEqual({ redirect: "/panel/giris/dogrulama" });
    expect(await catchRedirect(() => verifyTwoFactorAction(null, form({ code })))).toMatchObject({ value: { ok: false } });
  });

  it("panel girişi 5 hatada kilitlenir; açık yönlendirme yok", async () => {
    const staff = await createAdmin("STAFF");
    for (let i = 0; i < 5; i++) await catchRedirect(() => adminLoginAction(null, form({ email: staff.email, password: `yanlis-${i}-xxxxx` })));
    expect((await db.adminUser.findUniqueOrThrow({ where: { id: staff.id } })).lockedUntil!.getTime()).toBeGreaterThan(Date.now());
    expect(await catchRedirect(() => adminLoginAction(null, form({ email: staff.email, password: PW })))).toMatchObject({ value: { ok: false } });

    const s2 = await createAdmin("STAFF");
    resetRequest();
    expect(await catchRedirect(() => adminLoginAction(null, form({ email: s2.email, password: PW, next: "//evil.com/panel" })))).toEqual({ redirect: "/panel" });
  });
});

describe("iş akışları", () => {
  it("davet koduyla gelen aday → üyeye dönüştür → ödül EARNED → verildi (GIVEN); aday CONVERTED", async () => {
    const referrer = await createMember({ firstName: "Davetçi" });
    const name = `QA Arkadaş ${uid()}`;
    const phone = uniquePhone();
    await requestTrial(null, form({ fullName: name, phone, kvkkConsent: "on", source: "TRIAL", referralCode: referrer.referralCode }));
    const lead = await db.lead.findFirstOrThrow({ where: { fullName: name }, include: { referralReward: true } });
    expect(lead.referralReward?.status).toBe("PENDING");

    const staff = await createAdmin("STAFF");
    resetRequest();
    await actAsAdmin(staff.id);
    const r = await convertLeadAction(null, form({ leadId: lead.id, firstName: "QA", lastName: "Arkadaş", phone }));
    expect(r).toMatchObject({ ok: true, data: { inviteUrl: expect.stringContaining("/uye/davet/") } });
    const after = await db.lead.findUniqueOrThrow({ where: { id: lead.id }, include: { referralReward: true, convertedMember: true } });
    expect(after.status).toBe("CONVERTED");
    expect(after.referralReward?.status).toBe("EARNED");
    expect(after.convertedMember?.referredById).toBe(referrer.id);

    // İkinci dönüştürme engellenir
    expect(await convertLeadAction(null, form({ leadId: lead.id, firstName: "QA", lastName: "B", phone: uniquePhone() }))).toMatchObject({ ok: false });

    await markRewardGivenAction(form({ id: after.referralReward!.id }));
    const given = await db.referralReward.findUniqueOrThrow({ where: { id: after.referralReward!.id } });
    expect(given.status).toBe("GIVEN");
    expect(given.givenAt).toBeInstanceOf(Date);
  });

  it("blog yazısı yayınlanınca 'posts' etiketi geçersizlenir ve public sorguda görünür; taslağa alınca kaybolur", async () => {
    const staff = await createAdmin("STAFF");
    await actAsAdmin(staff.id);
    const slug = `qa-yazi-${uid()}`;
    const created = await catchRedirect(() => savePostAction(null, form({ title: "QA Yazı", slug, excerpt: "Özet", body: "# Merhaba\n\n<script>alert(1)</script>", isPublished: "on" })));
    expect("redirect" in created && created.redirect).toMatch(/^\/panel\/blog\/[a-z0-9]+\?kaydedildi=1$/);
    expect(ctx.updatedTags).toContain("posts");
    const post = await getPostBySlug(slug);
    expect(post?.title).toBe("QA Yazı");
    const id = (await db.post.findUniqueOrThrow({ where: { slug } })).id;
    ctx.updatedTags.length = 0;
    expect(await savePostAction(null, form({ id, title: "QA Yazı", slug, excerpt: "Özet", body: "x" }))).toMatchObject({ ok: true });
    expect(ctx.updatedTags).toContain("posts");
    expect(await getPostBySlug(slug)).toBeNull();
  });

  it("ayarlar (OWNER + 2FA): hero başlığı kaydedilir, 'settings' etiketi geçersizlenir", async () => {
    const owner = await createAdmin("OWNER", { totp: true });
    await actAsAdmin(owner.id);
    const r = await saveSettingsAction(null, settingsForm("QA HERO BAŞLIK"));
    expect(r).toMatchObject({ ok: true });
    expect(ctx.updatedTags).toContain("settings");
    expect((await db.siteSettings.findUniqueOrThrow({ where: { id: "singleton" } })).heroTitle).toBe("QA HERO BAŞLIK");
  });

  it("hizmet yayından kaldırılınca 'services' etiketi geçersizlenir", async () => {
    const staff = await createAdmin("STAFF");
    await actAsAdmin(staff.id);
    const slug = `qa-hizmet-${uid()}`;
    const r = await catchRedirect(() => saveServiceAction(null, form({ title: "QA Hizmet", slug, summary: "Özet", body: "Gövde", isPublished: "on" })));
    expect(r).toMatchObject({ redirect: expect.stringMatching(/^\/panel\/icerik\/hizmetler\/[a-z0-9]+\?kaydedildi=1$/) });
    expect(ctx.updatedTags).toContain("services");
    const s = await db.service.findUniqueOrThrow({ where: { slug } });
    ctx.updatedTags.length = 0;
    await catchRedirect(() => saveServiceAction(null, form({ id: s.id, title: "QA Hizmet", slug, summary: "Özet", body: "Gövde" })));
    expect((await db.service.findUniqueOrThrow({ where: { slug } })).isPublished).toBe(false);
    expect(ctx.updatedTags).toContain("services");
    // Silme STAFF'a açık (içerik), ama yalnızca geçerli kimlikle
    await catchRedirect(() => deleteContentAction(form({ kind: "service", id: s.id })));
  });
});
