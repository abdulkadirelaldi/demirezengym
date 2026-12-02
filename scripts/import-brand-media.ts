// Gökhun Demirezen fotoğraflarını ve gerçek kurucu/eğitmen bilgisini siteye aktarır.
// Kaynak: design-assets/gokhun/ (Instagram @gokhun_demirezen, orijinal çözünürlük; hero için macOS Vision ile dekupe).
// İdempotent: aynı originalName ile yüklenmiş medya tekrar yüklenmez; ayarlar/eğitmen upsert edilir.
//
// Çalıştırma (yerel):  pnpm import:brand
// Üretim: uygulama konteynerinde aynı komut (UPLOAD_DIR + DATABASE_URL env'den), design-assets kopyalanarak.
import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { db } from "@/lib/db";
import { processPublicImage } from "@/lib/media";
import { Prisma } from "@/generated/prisma/client";

const ASSET_DIR = path.resolve(process.cwd(), "design-assets");
const ROOT = path.join(ASSET_DIR, "gokhun");

// `dir` verilmezse design-assets/gokhun altında aranır; `prefix` originalName önekidir (idempotentlik anahtarı).
type Asset = { key: string; file: string; alt: string; dir?: string; prefix?: string };

const ASSETS: Asset[] = [
  { key: "hero", file: "islenmis/hero-gokhun-dekupe.png", alt: "Demirezen Gym kurucusu Gökhun Demirezen poz verirken" },
  { key: "portrait", file: "islenmis/gokhun-portre.jpg", alt: "Gökhun Demirezen, Demirezen Gym neon tabelasının önünde" },
  { key: "stage", file: "instagram/gokhun_02_Cvuic2tKPPq_1440x1440.jpg", alt: "Gökhun Demirezen vücut geliştirme şampiyonası sahnesinde" },
  { key: "g-pullup", file: "instagram/gokhun_00_Cvuic2tKPPq_1440x1775.jpg", alt: "Demirezen Gym'de barfiks antrenmanı" },
  { key: "g-pose", file: "instagram/gokhun_01_Cvuic2tKPPq_1440x1791.jpg", alt: "Demirezen Gym antrenman alanında çift biseps pozu" },
  { key: "g-floor", file: "instagram/gokhun_10_DFnIBH3Asd__1440x1800.jpg", alt: "Demirezen Gym'in ekipman alanı, kırmızı aydınlatma" },
  { key: "g-led", file: "instagram/gokhun_12_CpnVwLAKS_t_1440x1800.jpg", alt: "Demirezen Gym LED logosu önünde yan göğüs pozu" },
  { key: "g-front", file: "instagram/gokhun_13_CpnVwLAKS_t_1440x1800.jpg", alt: "Demirezen Gym'de önden lat pozu" },
  { key: "blog-salon", file: "islenmis/blog-salon.jpg", alt: "Gökhun Demirezen, Demirezen Gym antrenman alanında" },
  { key: "g-night", file: "instagram/gokhun_09_DFnIBH3Asd__1440x1800.jpg", alt: "Gece antrenmanı sonrası salon girişi" },
];

// Hizmet kapak görselleri (2026-12-01, proje sahibi iletti). Anahtar = hizmet slug'ı.
const SERVICE_COVERS: Asset[] = [
  { key: "fitness", file: "01-fitness.webp", alt: "Kırmızı ışık önünde kettlebell ve dambıl" },
  { key: "vucut-gelistirme", file: "02-vucut-gelistirme.webp", alt: "Bara takılı olimpik ağırlık plakası" },
  { key: "reformer-pilates", file: "03-reformer-pilates.webp", alt: "Ahşap gövdeli reformer pilates aleti" },
  { key: "musabaka-hazirligi", file: "04-musabaka-hazirligi.webp", alt: "Kırmızı zemin önünde altın şampiyonluk kupası" },
  { key: "fizyoterapi", file: "05-fizyoterapi.webp", alt: "Egzersiz minderi, masaj topu ve terapi ekipmanları" },
  { key: "sporcu-beslenmesi", file: "06-sporcu-beslenmesi.webp", alt: "Izgara tavuk, pirinç ve sebzeli öğün kabı yanında shaker" },
].map((a) => ({ ...a, dir: "hizmetler", prefix: "hizmet" }));

const GALLERY: { key: string; caption: string; category: string }[] = [
  { key: "g-floor", caption: "Antrenman alanı", category: "Salon" },
  { key: "g-pullup", caption: "Barfiks ve serbest ağırlık alanı", category: "Salon" },
  { key: "g-led", caption: "Demirezen Gym", category: "Salon" },
  { key: "g-pose", caption: "Form zamanı", category: "Antrenman" },
  { key: "g-front", caption: "Disiplin", category: "Antrenman" },
  { key: "stage", caption: "Şampiyona sahnesi", category: "Etkinlik" },
  { key: "g-night", caption: "Gece antrenmanı", category: "Antrenman" },
];

async function importAsset(a: Asset): Promise<string> {
  const originalName = `${a.prefix ?? "gokhun"}/${a.key}${path.extname(a.file)}`;
  const existing = await db.media.findFirst({ where: { originalName }, select: { id: true } });
  if (existing) return existing.id;
  const buf = await readFile(a.dir ? path.join(ASSET_DIR, a.dir, a.file) : path.join(ROOT, a.file));
  const img = await processPublicImage(buf);
  const row = await db.media.create({
    data: {
      kind: "IMAGE", storageKey: img.storageKey, originalName, mimeType: "image/webp", sizeBytes: img.sizeBytes,
      width: img.width, height: img.height, variants: img.variants, alt: a.alt,
    },
    select: { id: true },
  });
  console.log(`  + ${a.key} → ${img.width}×${img.height}`);
  return row.id;
}

async function main() {
  const ids: Record<string, string> = {};
  for (const a of ASSETS) ids[a.key] = await importAsset(a);

  // Gerçek kurucu/baş antrenör profili
  await db.trainer.upsert({
    where: { slug: "gokhun-demirezen" },
    create: {
      slug: "gokhun-demirezen", name: "Gökhun Demirezen", title: "Kurucu & Baş Antrenör",
      photoId: ids.portrait, sortOrder: -10, isPublished: true,
      specialties: ["muscle", "strength", "competition", "fat_loss"],
      certificates: [
        "2021 Türkiye Vücut Geliştirme Şampiyonu (100 kg)",
        "3. Kademe Vücut Geliştirme ve Fitness Antrenörü",
        "3. Kademe Güreş Antrenörü",
        "Gaziosmanpaşa Üniversitesi Spor Bilimleri Fakültesi",
      ],
      instagramUrl: "https://www.instagram.com/gokhun_demirezen/",
      bio: "Demirezen Gym'in kurucusu ve baş antrenörü. 2021 Türkiye Vücut Geliştirme Şampiyonu (100 kg). Kişisel antrenman, vücut geliştirme ve müsabaka hazırlığı programlarını bizzat yönetiyor.",
    },
    update: { photoId: ids.portrait },
  });

  // Uydurma isim göstermemek için yer tutucu eğitmenleri yayından kaldır (silinmez; panelden düzenlenip açılabilir)
  const hidden = await db.trainer.updateMany({ where: { slug: { startsWith: "egitmen-" }, isPublished: true }, data: { isPublished: false } });

  // Galeri: kurumsal tasarımda (2026-12-02) kişi fotoğrafları galeride yok → kurucu fotoğraflarından oluşan
  // öğeler YAYINDAN KALDIRILIR (silinmez; panelden geri açılabilir). Yeni galeri öğesi eklenmez.
  const founderMedia = GALLERY.map((g) => ids[g.key]);
  const unpublished = await db.galleryItem.updateMany({ where: { mediaId: { in: founderMedia }, isPublished: true }, data: { isPublished: false } });

  // Hizmet kapakları (yalnızca mevcut hizmetlere; slug yoksa atlanır)
  let covers = 0;
  for (const a of SERVICE_COVERS) {
    const service = await db.service.findUnique({ where: { slug: a.key }, select: { id: true, coverId: true } });
    if (!service) {
      console.warn(`  ! hizmet bulunamadı: ${a.key}`);
      continue;
    }
    const coverId = await importAsset(a);
    if (service.coverId) continue; // panelden seçilmiş kapak varsa dokunma
    await db.service.update({ where: { id: service.id }, data: { coverId } });
    covers++;
  }

  // Blog kapakları: elimizdeki uygun görseller (yalnızca kapağı boş yazılara). Anahtar = medya anahtarı.
  const coverOf = async (key: string) => importAsset(SERVICE_COVERS.find((a) => a.key === key)!);
  const POST_COVERS: Record<string, string> = {
    "yeni-baslayanlar-icin-ilk-4-hafta": await coverOf("fitness"),
    "reformer-pilates-kimler-icin-uygun": await coverOf("reformer-pilates"),
  };
  let postCovers = 0;
  for (const [slug, coverId] of Object.entries(POST_COVERS)) {
    // Boş kapak ya da eski kurucu fotoğrafı (blog-salon) ise değiştir; panelden seçilmiş başka kapağa dokunma.
    const r = await db.post.updateMany({ where: { slug, OR: [{ coverId: null }, { coverId: ids["blog-salon"] }] }, data: { coverId } });
    postCovers += r.count;
  }

  // Kurumsal açılış + hakkımızda (2026-12-02: kişi değil salon ön planda; yalnızca doğrulanabilir bilgiler)
  await db.siteSettings.upsert({ where: { id: "singleton" }, create: { id: "singleton" }, update: {} });
  await db.siteSettings.update({
    where: { id: "singleton" },
    data: {
      heroImageId: await coverOf("vucut-gelistirme"),
      heroTitle: "Atakum'da modern antrenman merkezi",
      heroSubtitle:
        "Fitness, reformer pilates, kişisel antrenman ve sporcu beslenmesi tek çatı altında. Hedefine göre planlanmış, düzenli takip edilen bir program.",
      heroStats: [
        { value: "7", label: "Branş" },
        { value: "1:1", label: "Kişisel antrenman" },
        { value: "1.4K+", label: "Topluluk" },
      ] satisfies Prisma.InputJsonValue,
      aboutTitle: "Hedefe göre planlanan antrenman",
      aboutBody: [
        "Demirezen Gym, Atakum Körfez'de, Çilingiroğlu Caddesi üzerinde hizmet veren bir spor salonudur. Fitness, vücut geliştirme, reformer pilates, crossfit, müsabaka hazırlığı, fizyoterapi ve sporcu beslenmesi hizmetlerini tek çatı altında sunar.",
        "",
        "Her üyenin programı hedefine ve seviyesine göre planlanır. Kişisel antrenman desteğiyle hareketler doğru teknikle öğretilir; ilerleme düzenli ölçümlerle takip edilir.",
        "",
        "Amacımız, her seviyeden sporcunun güvenli ve sürdürülebilir şekilde gelişmesini sağlamak.",
      ].join("\n"),
    },
  });

  console.log(`Tamam: ${ASSETS.length} medya, ${covers} hizmet kapağı, ${postCovers} blog kapağı, kurucu profili, ${hidden.count} yer tutucu eğitmen gizlendi, ${unpublished.count} kurucu fotoğrafı galeriden kaldırıldı.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
