// QA-01: public sorgular yalnızca YAYINDA olanları döndürür (taslak/rızasız/yayından kaldırılmış içerik SIZMAZ).
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import {
  getGalleryItems, getLatestPosts, getPostBySlug, getPublishedFaqs, getPublishedPlans, getPublishedPosts, getPublishedServices,
  getPublishedTestimonials, getPublishedTrainers, getPublishedTransformations, getReferrerByCode, getServiceBySlug, getTrainerBySlug,
} from "@/server/queries/public";
import { cleanupQa, createMember, uid } from "../helpers/fixtures";

const t = uid();
const SLUG = (s: string) => `qa-${s}-${t}`;
const ids = { media: [] as string[], transformations: [] as string[], testimonials: [] as string[], faqs: [] as string[], gallery: [] as string[], trainers: [] as string[], plans: [] as string[] };

async function media() {
  const m = await db.media.create({ data: { kind: "IMAGE", storageKey: `2026/11/${randomBytes(16).toString("hex")}.webp`, originalName: "qa.webp", mimeType: "image/webp", sizeBytes: 1, alt: "qa" } });
  ids.media.push(m.id);
  return m.id;
}

beforeAll(async () => {
  await cleanupQa();
  const now = Date.now();
  await db.post.createMany({
    data: [
      { slug: SLUG("taslak"), title: "QA Taslak", excerpt: "x", body: "x", isPublished: false, publishedAt: null },
      { slug: SLUG("taslak-tarihli"), title: "QA Taslak Tarihli", excerpt: "x", body: "x", isPublished: false, publishedAt: new Date(now - 1000) },
      { slug: SLUG("yayinda"), title: "QA Yayında", excerpt: "x", body: "x", isPublished: true, publishedAt: new Date(now - 1000) },
      { slug: SLUG("ileri-tarih"), title: "QA İleri Tarihli", excerpt: "x", body: "x", isPublished: true, publishedAt: new Date(now + 7 * 86400_000) },
    ],
  });
  await db.service.createMany({
    data: [
      { slug: SLUG("gizli-hizmet"), title: "QA Gizli Hizmet", summary: "x", body: "x", isPublished: false },
      { slug: SLUG("acik-hizmet"), title: "QA Açık Hizmet", summary: "x", body: "x", isPublished: true, sortOrder: 9999 },
    ],
  });
  const [b1, a1, b2, a2, b3, a3] = await Promise.all([media(), media(), media(), media(), media(), media()]);
  const tr = await Promise.all([
    db.transformation.create({ data: { displayName: "QA Rızasız", headline: "x", beforeId: b1, afterId: a1, consentConfirmed: false, isPublished: true } }),
    db.transformation.create({ data: { displayName: "QA Taslak Dönüşüm", headline: "x", beforeId: b2, afterId: a2, consentConfirmed: true, isPublished: false } }),
    db.transformation.create({ data: { displayName: "QA Yayında Dönüşüm", headline: "x", beforeId: b3, afterId: a3, consentConfirmed: true, isPublished: true } }),
  ]);
  ids.transformations = tr.map((x) => x.id);
  ids.testimonials = [(await db.testimonial.create({ data: { name: "QA Gizli Yorum", content: "x", isPublished: false } })).id];
  ids.faqs = [(await db.faq.create({ data: { question: "QA Gizli SSS?", answer: "x", isPublished: false } })).id];
  ids.gallery = [(await db.galleryItem.create({ data: { mediaId: await media(), caption: "QA Gizli Galeri", isPublished: false } })).id];
  ids.trainers = [(await db.trainer.create({ data: { slug: SLUG("gizli-egitmen"), name: "QA Gizli Eğitmen", title: "x", isPublished: false } })).id];
  ids.plans = [(await db.plan.create({ data: { slug: SLUG("gizli-paket"), name: "QA Gizli Paket", period: "MONTHLY", durationDays: 30, isPublished: false } })).id];
});

afterAll(async () => {
  await db.transformation.deleteMany({ where: { id: { in: ids.transformations } } });
  await db.testimonial.deleteMany({ where: { id: { in: ids.testimonials } } });
  await db.faq.deleteMany({ where: { id: { in: ids.faqs } } });
  await db.galleryItem.deleteMany({ where: { id: { in: ids.gallery } } });
  await db.trainer.deleteMany({ where: { id: { in: ids.trainers } } });
  await db.plan.deleteMany({ where: { id: { in: ids.plans } } });
  await db.media.deleteMany({ where: { id: { in: ids.media } } });
  await cleanupQa();
});

describe("blog", () => {
  it("taslak yazı listede ve detayda yok; yayındaki var", async () => {
    const { items } = await getPublishedPosts({ page: 1, pageSize: 100 });
    const slugs = items.map((p) => p.slug);
    expect(slugs).toContain(SLUG("yayinda"));
    expect(slugs).not.toContain(SLUG("taslak"));
    expect(slugs).not.toContain(SLUG("taslak-tarihli"));
    expect(await getPostBySlug(SLUG("taslak"))).toBeNull();
    expect(await getPostBySlug(SLUG("taslak-tarihli"))).toBeNull();
    expect(await getPostBySlug(SLUG("yayinda"))).not.toBeNull();
    expect((await getLatestPosts(50)).map((p) => p.slug)).not.toContain(SLUG("taslak"));
  });

  it("geçersiz slug biçimleri güvenle null", async () => {
    for (const s of ["../etc/passwd", "A B", "x".repeat(200), "' OR 1=1 --"]) expect(await getPostBySlug(s)).toBeNull();
  });

  // HATA ADAYI: publishedAt gelecekteyse yazı yine de görünüyor (publishedPostWhere publishedAt <= now kontrol etmiyor).
  // Panelde ileri tarihli yayın özelliği yoksa düşük önem. Bkz. docs/test-report.md BUG-03.
  it.fails("ileri tarihli (publishedAt > now) yazı henüz listelenmez", async () => {
    const { items } = await getPublishedPosts({ page: 1, pageSize: 100 });
    expect(items.map((p) => p.slug)).not.toContain(SLUG("ileri-tarih"));
  });
});

describe("diğer içerik", () => {
  it("yayında olmayan hizmet listede/detayda yok", async () => {
    const list = (await getPublishedServices()).map((s) => s.slug);
    expect(list).toContain(SLUG("acik-hizmet"));
    expect(list).not.toContain(SLUG("gizli-hizmet"));
    expect(await getServiceBySlug(SLUG("gizli-hizmet"))).toBeNull();
  });
  it("dönüşüm: rızasız veya taslak SIZMAZ", async () => {
    const names = (await getPublishedTransformations()).map((x) => x.displayName);
    expect(names).toContain("QA Yayında Dönüşüm");
    expect(names).not.toContain("QA Rızasız");
    expect(names).not.toContain("QA Taslak Dönüşüm");
  });
  it("taslak yorum / SSS / galeri / eğitmen / paket SIZMAZ", async () => {
    expect((await getPublishedTestimonials()).map((x) => x.name)).not.toContain("QA Gizli Yorum");
    expect((await getPublishedFaqs()).map((x) => x.question)).not.toContain("QA Gizli SSS?");
    expect(JSON.stringify(await getGalleryItems())).not.toContain("QA Gizli Galeri");
    expect((await getPublishedTrainers()).map((x) => x.slug)).not.toContain(SLUG("gizli-egitmen"));
    expect(await getTrainerBySlug(SLUG("gizli-egitmen"))).toBeNull();
    expect((await getPublishedPlans()).map((x) => x.slug)).not.toContain(SLUG("gizli-paket"));
  });
  it("public sonuçlarda iç alanlar yok (staffNote, notes, passwordHash, ipHash)", async () => {
    const dump = JSON.stringify([await getPublishedServices(), await getPublishedTrainers(), await getPublishedPlans(), await getPublishedPosts({ page: 1, pageSize: 5 })]);
    expect(dump).not.toMatch(/passwordHash|ipHash|staffNote|"notes"|isPublished/);
  });
});

describe("davet eden (getReferrerByCode)", () => {
  it("aktif üye → yalnızca ad + kod; soyad/telefon yok. Davetli/kapalı üye → null", async () => {
    const m = await createMember({ firstName: "Davetçi" });
    const r = await getReferrerByCode(m.referralCode.toLowerCase());
    expect(r).toEqual({ firstName: "Davetçi", code: m.referralCode });
    const inv = await createMember({ status: "INVITED" });
    const dis = await createMember({ status: "DISABLED" });
    expect(await getReferrerByCode(inv.referralCode)).toBeNull();
    expect(await getReferrerByCode(dis.referralCode)).toBeNull();
    expect(await getReferrerByCode("<script>")).toBeNull();
    expect(await getReferrerByCode("")).toBeNull();
  });
});
