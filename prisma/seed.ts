// Başlangıç verisi — tekrar çalıştırılabilir (idempotent): mevcut kayıtların ÜZERİNE YAZMAZ.
//   pnpm db:seed
// Gerçek bilgiler: CLAUDE.md "Gerçek bilgiler" (Instagram @demirezengym). Bilinmeyenler AÇIK yer tutucudur
// (telefon, saatler, fiyatlar, eğitmen adları) ve panelden düzenlenir. Uydurma kişi/fiyat/yorum YOK.
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { addDaysToKey, istanbulDateKey, istanbulToUtc, keyToDbDate, weekdayOfKey } from "../src/lib/time";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL tanımlı değil");
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
const isProd = process.env.NODE_ENV === "production";

// ───────────── Hizmetler (Instagram'daki gerçek liste) ─────────────

const services = [
  {
    slug: "fitness",
    title: "Fitness",
    icon: "activity",
    tags: ["fat_loss", "conditioning", "strength", "muscle"],
    summary: "Modern ekipmanlarla kuvvet, kondisyon ve genel form için kişiye uygun planlanan antrenmanlar.",
    body: `## Fitness ile düzenli bir başlangıç

Fitness; kuvvet, dayanıklılık ve hareket kabiliyetini birlikte geliştiren temel antrenman biçimidir. Salonumuzdaki serbest ağırlık, makine ve kardiyo alanlarında hedefine uygun bir programla çalışırsın.

### Neler yapıyoruz?

- Başlangıçta hedefini ve antrenman geçmişini konuşuyoruz
- Temel hareketlerin doğru tekniğini birlikte öğreniyoruz
- Haftalık plana kuvvet, kardiyo ve mobilite çalışmalarını dengeli yerleştiriyoruz
- İlerlemeni düzenli ölçümlerle takip ediyoruz

### Kimler için?

Yeni başlayanlardan uzun süredir antrenman yapanlara kadar herkes için uygundur. Program, seviyene ve haftada ayırabileceğin süreye göre şekillenir.

> Sonuçlar kişiden kişiye değişir; düzenli antrenman, uyku ve beslenme ilerlemenin temelidir.`,
  },
  {
    slug: "vucut-gelistirme",
    title: "Vücut Geliştirme",
    icon: "dumbbell",
    tags: ["muscle", "strength", "competition"],
    summary: "Kas kütlesini ve vücut oranlarını hedefleyen, ilerleyici yüklenmeye dayalı hipertrofi programları.",
    body: `## Kas gelişimine odaklı antrenman

Vücut geliştirme; kas kütlesini artırmayı ve vücut oranlarını dengelemeyi hedefler. Programlar ilerleyici yüklenme, doğru hacim ve yeterli toparlanma ilkelerine dayanır.

### Program yapısı

- Bölgesel (split) veya itiş–çekiş–bacak düzeninde haftalık plan
- Her harekette kontrollü tempo ve tam hareket açıklığı
- Ağırlık, tekrar ve set sayısının düzenli kaydı
- Zayıf bölgeler için ek çalışmalar

### Beslenme desteği

Kas gelişimi yalnızca antrenmanla sınırlı değildir. Sporcu beslenmesi hizmetimizle antrenmanını destekleyen bir beslenme düzeni oluşturabilirsin.`,
  },
  {
    slug: "reformer-pilates",
    title: "Reformer Pilates",
    icon: "pilates",
    tags: ["mobility", "rehab", "conditioning"],
    summary: "Reformer aletiyle core gücü, postür, denge ve esneklik için kontrollü, düşük etkili çalışmalar.",
    body: `## Reformer Pilates

Reformer, yaylı direnç sistemiyle çalışan bir pilates aletidir. Hareketler kontrollü ve eklemlere nazik olduğundan farklı seviyedeki kişiler için uyarlanabilir.

### Faydaları

- Derin core kaslarının güçlenmesi
- Postür ve vücut farkındalığının gelişmesi
- Esneklik ve denge çalışması
- Düşük etkili, kontrollü yüklenme

### Ders düzeni

Dersler küçük gruplar halinde planlanır; böylece eğitmen herkesin hareketini yakından takip edebilir. Ders programını ve boş kontenjanları **Ders Programı** sayfasından görebilirsin.

> Bel, boyun veya eklem şikâyetin varsa derse başlamadan önce eğitmenimizle paylaş; gerekiyorsa hekim onayı al.`,
  },
  {
    slug: "musabaka-hazirligi",
    title: "Müsabaka Hazırlığı",
    icon: "trophy",
    tags: ["competition", "muscle", "nutrition"],
    summary: "Vücut geliştirme ve fitness yarışmalarına hazırlananlar için antrenman, beslenme ve poz planlaması.",
    body: `## Sahneye hazırlık

Müsabaka hazırlığı; uzun soluklu, disiplin gerektiren bir süreçtir. Antrenman, beslenme ve sahne hazırlığı birlikte planlanır.

### Süreç

- Mevcut durum değerlendirmesi ve hedef yarışma takvimi
- Dönemsel antrenman planı (hacim, yoğunluk, kardiyo)
- Beslenme düzeninin aşamalı olarak ayarlanması
- Poz çalışması ve sahne öncesi son haftaların planı

Hazırlık süreci kişiye özeldir; ayrıntılı bilgi için salonumuzla iletişime geçebilirsin.`,
  },
  {
    slug: "fizyoterapi",
    title: "Fizyoterapi",
    icon: "heart",
    tags: ["rehab", "mobility"],
    summary: "Hareket kısıtlılıklarında ve sakatlık sonrası antrenmana dönüşte değerlendirmeye dayalı destek.",
    body: `## Fizyoterapi desteği

Sakatlık sonrası antrenmana dönmek veya hareket kısıtlılıklarıyla güvenle çalışmak isteyenler için fizyoterapi desteği sunuyoruz.

### Nasıl ilerliyor?

- Önce mevcut durumun ve hareket kabiliyetin değerlendirilir
- Kişiye özel egzersiz planı hazırlanır
- Antrenman programın bu plana göre uyarlanır

Fizyoterapi hizmeti tıbbi tanı ve tedavinin yerini tutmaz; gerekli durumlarda hekimine danışmanı öneririz. Ayrıntılı bilgi ve randevu için bizimle iletişime geç.`,
  },
  {
    slug: "sporcu-beslenmesi",
    title: "Sporcu Beslenmesi",
    icon: "apple",
    tags: ["nutrition", "fat_loss", "muscle", "competition"],
    summary: "Antrenman hedefine uygun, sürdürülebilir beslenme düzeni ve takip.",
    body: `## Antrenmanını destekleyen beslenme

Hedefin yağ yakmak, kas kazanmak ya da performansını artırmak olsun; beslenme düzeni sonucu doğrudan etkiler.

### Neler sunuyoruz?

- Günlük enerji ve makro besin ihtiyacının hesaplanması
- Antrenman günlerine göre öğün planlaması
- Sürdürülebilir, yasaklara değil dengeye dayalı öneriler
- Düzenli takip ve ihtiyaca göre güncelleme

Günlük kalori ihtiyacını kabaca görmek için **Hesaplayıcılar** sayfamızı kullanabilirsin. Sağlık sorunun varsa beslenme düzenini değiştirmeden önce hekimine danış.`,
  },
  {
    slug: "crossfit",
    title: "Crossfit",
    icon: "flame",
    tags: ["conditioning", "fat_loss", "strength"],
    summary: "Fonksiyonel hareketler, kuvvet ve yüksek tempolu kondisyon çalışmalarının birleştiği grup dersleri.",
    body: `## Crossfit dersleri

Crossfit; kaldırış, jimnastik temelli hareketler ve kondisyon çalışmalarını birleştiren, yüksek tempolu bir antrenman yöntemidir. Dersler grup halinde ve eğitmen eşliğinde yapılır.

### Bir ders nasıl geçer?

1. Isınma ve mobilite
2. Teknik / kuvvet bölümü
3. Günün antrenmanı (WOD)
4. Soğuma ve esneme

Her hareket seviyene göre ölçeklenir; yeni başlıyorsan ilk derslerde tekniğe odaklanırız. Güncel ders saatleri **Ders Programı** sayfasındadır.`,
  },
];

// ───────────── Eğitmenler (AÇIK yer tutucu) ─────────────

const trainers = [
  { slug: "egitmen-1", name: "Eğitmen 1", title: "Fitness ve Vücut Geliştirme Eğitmeni", specialties: ["muscle", "strength", "fat_loss"] },
  { slug: "egitmen-2", name: "Eğitmen 2", title: "Reformer Pilates Eğitmeni", specialties: ["mobility", "rehab", "conditioning"] },
  { slug: "egitmen-3", name: "Eğitmen 3", title: "Crossfit ve Fonksiyonel Antrenman Eğitmeni", specialties: ["conditioning", "fat_loss", "strength"] },
].map((t, i) => ({
  ...t,
  bio: "Bu bir yer tutucu profildir. Eğitmen bilgileri, fotoğrafı ve sertifikaları yönetim panelinden güncellenecektir.",
  sortOrder: i * 10,
}));

// ───────────── Paketler (fiyat bilinmiyor → null = "Fiyat için arayın") ─────────────

const plans = [
  {
    slug: "aylik-uyelik", name: "Aylık Üyelik", period: "MONTHLY" as const, durationDays: 30, isFeatured: false,
    tags: ["fat_loss", "muscle", "strength", "conditioning"],
    features: ["Fitness alanı sınırsız kullanım", "Başlangıç değerlendirmesi", "Üye portalı ile ilerleme takibi"],
  },
  {
    slug: "3-aylik-uyelik", name: "3 Aylık Üyelik", period: "QUARTERLY" as const, durationDays: 90, isFeatured: true,
    tags: ["fat_loss", "muscle", "strength", "conditioning", "nutrition"],
    features: ["Fitness alanı sınırsız kullanım", "Başlangıç değerlendirmesi ve program", "Aylık ölçüm takibi", "Üyelik dondurma hakkı"],
  },
  {
    slug: "yillik-uyelik", name: "Yıllık Üyelik", period: "ANNUAL" as const, durationDays: 365, isFeatured: false,
    tags: ["muscle", "strength", "competition", "fat_loss"],
    features: ["Fitness alanı sınırsız kullanım", "Dönemsel program güncellemesi", "Düzenli ölçüm takibi", "Üyelik dondurma hakkı"],
  },
  {
    slug: "reformer-pilates-8-ders", name: "Reformer Pilates 8 Ders", period: "SESSION_PACK" as const, durationDays: 45, isFeatured: false,
    tags: ["mobility", "rehab", "conditioning"],
    features: ["8 ders reformer pilates", "Küçük grup dersleri", "Ders programından online rezervasyon"],
  },
].map((p, i) => ({ ...p, priceKurus: null, sortOrder: i * 10 }));

// ───────────── Ders tipleri ve örnek oturumlar ─────────────

const classTypes = [
  { slug: "reformer-pilates", name: "Reformer Pilates", color: "red", durationMin: 50, capacity: 6, description: "Reformer aletiyle core, postür ve esneklik odaklı küçük grup dersi.", sortOrder: 0 },
  { slug: "crossfit", name: "Crossfit", color: "white", durationMin: 60, capacity: 12, description: "Kuvvet ve kondisyonu birleştiren, seviyeye göre ölçeklenen grup dersi.", sortOrder: 10 },
  { slug: "fonksiyonel-antrenman", name: "Fonksiyonel Antrenman", color: "ink", durationMin: 45, capacity: 12, description: "Günlük hareketleri güçlendiren devre tarzı tüm vücut antrenmanı.", sortOrder: 20 },
];

/** Haftalık şablon: [ders slug, haftanın günü (1=Pzt), saat, eğitmen slug] */
const WEEKLY: [string, number, string, string][] = [
  ["reformer-pilates", 1, "10:00", "egitmen-2"],
  ["reformer-pilates", 1, "19:00", "egitmen-2"],
  ["reformer-pilates", 3, "10:00", "egitmen-2"],
  ["reformer-pilates", 3, "19:00", "egitmen-2"],
  ["reformer-pilates", 5, "18:00", "egitmen-2"],
  ["crossfit", 2, "19:00", "egitmen-3"],
  ["crossfit", 4, "19:00", "egitmen-3"],
  ["crossfit", 6, "11:00", "egitmen-3"],
  ["fonksiyonel-antrenman", 1, "18:00", "egitmen-3"],
  ["fonksiyonel-antrenman", 3, "18:00", "egitmen-3"],
  ["fonksiyonel-antrenman", 6, "13:00", "egitmen-1"],
];

// ───────────── SSS ─────────────

const faqs = [
  {
    question: "Ücretsiz deneme günü var mı?",
    answer: "Evet. **Ücretsiz Deneme** formunu doldurman yeterli; ekibimiz seni arayıp uygun bir gün ve saat belirler. Deneme gününde salonu gezip bir antrenman yapabilirsin.",
  },
  {
    question: "Üyelik ücretleri ne kadar?",
    answer: "Güncel fiyatlar ve kampanyalar için bizi arayabilir veya salona uğrayabilirsin. Paketlerimizin içeriğini **Paketler** sayfasında görebilirsin. Ödemeler salonda yapılır.",
  },
  {
    question: "Daha önce hiç spor yapmadım, başlayabilir miyim?",
    answer: "Elbette. İlk günlerde temel hareketlerin tekniğini öğrenmeye ve vücudunu alıştırmaya odaklanırız. Seviyene uygun bir başlangıç için **Sana Uygun Program** testini de deneyebilirsin.",
  },
  {
    question: "Kişisel antrenör (PT) hizmetiniz var mı?",
    answer: "Evet, kişisel antrenör eşliğinde çalışabilirsin. Program, hedefine ve haftalık müsaitliğine göre birlikte planlanır. Ayrıntılar için bizimle iletişime geç.",
  },
  {
    question: "Reformer pilates için deneyim gerekli mi?",
    answer: "Hayır. Dersler küçük gruplar halinde yapılır ve hareketler seviyene göre uyarlanır. Bel, boyun veya eklem şikâyetin varsa derse başlamadan önce eğitmenimize bilgi ver.",
  },
  {
    question: "Üyeliğimi dondurabilir miyim?",
    answer: "Belirli paketlerde üyelik dondurma hakkı bulunur. Dondurma süresi kadar üyelik bitiş tarihin ileri alınır. Koşullar için salonla iletişime geçebilirsin.",
  },
];

// ───────────── Blog (gerçekçi, faydalı içerik) ─────────────

const posts = [
  {
    slug: "yeni-baslayanlar-icin-ilk-4-hafta",
    title: "Yeni başlayanlar için ilk 4 hafta: salona alışma rehberi",
    category: "Antrenman",
    excerpt: "Salona yeni başlıyorsan ilk ayın hedefi kilo kaldırmak değil, alışkanlık kazanmak. Hafta hafta neye odaklanman gerektiğini anlattık.",
    seoDescription: "Spor salonuna yeni başlayanlar için 4 haftalık başlangıç rehberi: teknik, sıklık, toparlanma ve beslenme ipuçları.",
    body: `Spor salonuna başlamanın en zor kısmı ilk haftalardır. Motivasyon yüksektir ama neyi, ne kadar yapacağını bilmemek çoğu kişiyi ya sakatlığa ya da erken bırakmaya götürür. İlk ayın asıl hedefi **düzenli gelmek ve hareketleri doğru öğrenmek** olmalı.

## 1. hafta: tanışma ve teknik

- Haftada **2–3 gün**, her biri 45–60 dakika yeterli.
- Squat, hip hinge (kalça menteşesi), itiş, çekiş ve taşıma gibi temel hareket kalıplarını hafif yükle öğren.
- Her egzersizde 2–3 set, 10–12 tekrar; son tekrarda "2–3 tekrar daha yapabilirdim" hissi olmalı.
- Isınmayı atlama: 5–10 dakika hafif kardiyo ve eklem mobilitesi.

## 2. hafta: düzeni oturt

- Antrenman günlerini takvimine yaz; aynı saatlerde gelmek alışkanlığı kolaylaştırır.
- Kullandığın ağırlıkları ve tekrarları not al. Üye portalındaki ilerleme takibi bunun için var.
- Kas ağrısı normaldir ancak keskin, batan bir ağrı hissedersen o hareketi bırak ve eğitmene sor.

## 3. hafta: küçük artışlar

- Teknik oturduysa yükü **küçük adımlarla** artır (ör. 1–2,5 kg).
- Haftaya 15–20 dakikalık bir kardiyo bölümü ekleyebilirsin.
- Uykuna dikkat et: toparlanmanın büyük bölümü uykuda olur.

## 4. hafta: değerlendirme

- İlk günle karşılaştır: hangi hareketler kolaylaştı, hangi ağırlıklar arttı?
- Kilo ve çevre ölçülerini kaydet; tek bir sayıya değil genel eğilime bak.
- Sonraki ay için hedefini netleştir: yağ yakımı, kas gelişimi ya da kondisyon.

## Beslenme için üç basit kural

1. Her ana öğünde bir protein kaynağı bulundur.
2. Gün içinde yeterli su iç.
3. Yasaklarla değil, sürdürebileceğin küçük değişikliklerle başla.

> Herkesin başlangıç noktası farklıdır; sonuçlar kişiden kişiye değişir. Sağlık sorunun varsa antrenmana başlamadan önce hekimine danış.

Nereden başlayacağından emin değilsen **Sana Uygun Program** testini çöz ya da ücretsiz deneme günü için bize yaz.`,
  },
  {
    slug: "reformer-pilates-kimler-icin-uygun",
    title: "Reformer pilates kimler için uygun?",
    category: "Antrenman",
    excerpt: "Reformer pilates yalnızca esneklik için değil; core gücü, postür ve kontrollü kuvvet için de etkili. Kimlere uygun, nelere dikkat etmeli?",
    seoDescription: "Reformer pilates nedir, kimler için uygundur, ilk derste ne beklenir? Samsun Atakum'da reformer pilates hakkında merak edilenler.",
    body: `Reformer, kayan bir platform ve ayarlanabilir yaylardan oluşan bir pilates aletidir. Yaylar hem direnç hem destek sağladığı için aynı hareket yeni başlayan biri için kolaylaştırılabilir, deneyimli biri için zorlaştırılabilir.

## Kimler için uygun?

- **Yeni başlayanlar:** Hareketler kontrollüdür ve eklemlere nazik bir yüklenme sağlar.
- **Masa başı çalışanlar:** Postür, sırt ve core kaslarının güçlenmesine odaklanır.
- **Sporcular:** Denge, mobilite ve vücut kontrolünü geliştirerek diğer antrenmanları destekler.
- **Düşük etkili egzersiz arayanlar:** Zıplama ve ani darbeler yoktur.

## Nelere dikkat etmeli?

- Bel fıtığı, boyun düzleşmesi, yakın zamanda geçirilmiş bir ameliyat veya hamilelik gibi durumlarda **derse başlamadan önce hekimine danış** ve durumunu eğitmenle paylaş.
- Ağrı hissettiğin bir hareketi zorlamak yerine eğitmenden alternatif iste.
- İlk derslerde amaç nefes ve hareket kontrolünü öğrenmektir; yoğunluk zamanla artar.

## İlk derste ne beklemeli?

1. Eğitmen aleti ve güvenlik kurallarını anlatır.
2. Nefes ve core aktivasyonu üzerine kısa bir giriş yapılır.
3. Ayak çalışmaları, kalça köprüsü ve basit kol serileriyle temel akış öğretilir.
4. Ders esneme ve gevşemeyle biter.

## Ne kadar sıklıkla?

Haftada 2–3 ders, düzenli devam edildiğinde postür ve core gücünde fark edilir bir gelişim için iyi bir başlangıçtır. Fitness antrenmanlarıyla birlikte de planlanabilir.

> Her vücut farklıdır; sonuçlar kişiden kişiye değişir.

Güncel ders saatlerini ve boş kontenjanları **Ders Programı** sayfasında görebilir, üye girişi yaparak rezervasyon oluşturabilirsin.`,
  },
];

async function main() {
  // ── Yönetici (ADMIN_SEED_*). Varsa dokunulmaz.
  const adminEmail = process.env.ADMIN_SEED_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_SEED_PASSWORD;
  if (adminEmail && adminPassword) {
    if (adminPassword.length < 10) throw new Error("ADMIN_SEED_PASSWORD en az 10 karakter olmalı");
    const exists = await db.adminUser.findUnique({ where: { email: adminEmail } });
    if (!exists) {
      await db.adminUser.create({
        data: { email: adminEmail, name: "Salon Yöneticisi", role: "OWNER", passwordHash: await bcrypt.hash(adminPassword, 12) },
      });
      console.log("Yönetici oluşturuldu (OWNER). İlk girişte 2FA kurulumu istenir.");
    }
  } else {
    console.warn("ADMIN_SEED_EMAIL / ADMIN_SEED_PASSWORD tanımlı değil; yönetici oluşturulmadı.");
  }

  // ── Site ayarları (varsa dokunulmaz)
  await db.siteSettings.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      heroTitle: "DEMİREZEN",
      heroSubtitle: "Atakum'un gerçek gelişim salonu",
      heroStats: [
        { value: "1.4K+", label: "Instagram takipçisi" },
        { value: "7", label: "Farklı branş" },
        { value: "PT", label: "Kişisel antrenör" },
      ],
      aboutTitle: "Demirezen Gym",
      aboutBody:
        "Atakum Körfez'de; fitness, vücut geliştirme, reformer pilates, crossfit, müsabaka hazırlığı, fizyoterapi ve sporcu beslenmesini tek çatı altında sunan bir spor salonuyuz. Modern ekipmanlarımız ve kişisel antrenör desteğimizle hedefine uygun bir programla çalışmanı sağlıyoruz.",
      address: "Körfez, Çilingiroğlu Cd. No:12/A, 55270 Atakum/Samsun",
      instagramUrl: "https://www.instagram.com/demirezengym/",
      openingHours: [],
      seoDescription: "Atakum Samsun'da fitness, vücut geliştirme, reformer pilates, crossfit ve kişisel antrenör (PT) hizmeti veren spor salonu.",
    },
  });

  for (const [i, s] of services.entries()) {
    await db.service.upsert({ where: { slug: s.slug }, update: {}, create: { ...s, sortOrder: i * 10 } });
  }
  const trainerIds: Record<string, string> = {};
  for (const t of trainers) {
    const row = await db.trainer.upsert({ where: { slug: t.slug }, update: {}, create: t });
    trainerIds[t.slug] = row.id;
  }
  for (const p of plans) await db.plan.upsert({ where: { slug: p.slug }, update: {}, create: p });

  const typeIds: Record<string, { id: string; durationMin: number; capacity: number }> = {};
  for (const c of classTypes) {
    const row = await db.classType.upsert({ where: { slug: c.slug }, update: {}, create: c });
    typeIds[c.slug] = { id: row.id, durationMin: row.durationMin, capacity: row.capacity };
  }

  // ── Önümüzdeki 14 gün için örnek oturumlar (aynı ders + başlangıç varsa atlanır)
  const today = istanbulDateKey(new Date());
  let createdSessions = 0;
  for (let d = 0; d < 14; d++) {
    const key = addDaysToKey(today, d);
    const wd = weekdayOfKey(key);
    for (const [slug, day, time, trainerSlug] of WEEKLY) {
      if (day !== wd) continue;
      const type = typeIds[slug];
      const startsAt = istanbulToUtc(key, time)!;
      if (startsAt.getTime() < Date.now()) continue;
      const exists = await db.classSession.findFirst({ where: { classTypeId: type.id, startsAt } });
      if (exists) continue;
      await db.classSession.create({
        data: {
          classTypeId: type.id, trainerId: trainerIds[trainerSlug] ?? null, startsAt,
          endsAt: new Date(startsAt.getTime() + type.durationMin * 60_000), capacity: type.capacity,
        },
      });
      createdSessions++;
    }
  }

  // ── SSS (soru metni aynıysa atlanır)
  for (const [i, f] of faqs.entries()) {
    const exists = await db.faq.findFirst({ where: { question: f.question } });
    if (!exists) await db.faq.create({ data: { ...f, sortOrder: i * 10 } });
  }

  // ── Blog
  for (const [i, p] of posts.entries()) {
    await db.post.upsert({
      where: { slug: p.slug },
      update: {},
      create: { ...p, isPublished: true, publishedAt: new Date(Date.now() - (i + 1) * 5 * 24 * 3600_000) },
    });
  }

  // ── Demo üye (YALNIZCA geliştirme): +905550000001, şifre SEED_MEMBER_PASSWORD
  if (!isProd) {
    const phone = "+905550000001";
    const pw = process.env.SEED_MEMBER_PASSWORD;
    const exists = await db.member.findUnique({ where: { phone } });
    if (!exists) {
      const m = await db.member.create({
        data: {
          firstName: "Demo", lastName: "Üye", phone, email: null, referralCode: "DEMRZN",
          status: pw ? "ACTIVE" : "INVITED", passwordHash: pw ? await bcrypt.hash(pw, 12) : null,
          kvkkConsentAt: pw ? new Date() : null, trainerId: trainerIds["egitmen-1"] ?? null,
          goals: "Kondisyonumu artırmak ve düzenli antrenman alışkanlığı kazanmak.",
        },
      });
      const plan = await db.plan.findUnique({ where: { slug: "3-aylik-uyelik" } });
      const start = addDaysToKey(today, -20);
      await db.membership.create({
        data: {
          memberId: m.id, planId: plan?.id ?? null, planName: plan?.name ?? "3 Aylık Üyelik",
          startsOn: keyToDbDate(start), endsOn: keyToDbDate(addDaysToKey(start, 89)),
        },
      });
      await db.progressEntry.createMany({
        data: [
          { memberId: m.id, recordedOn: keyToDbDate(start), weightKg: 82.4, waistCm: 92, createdByAdmin: true, note: "Başlangıç ölçümü" },
          { memberId: m.id, recordedOn: keyToDbDate(addDaysToKey(start, 14)), weightKg: 81.1, waistCm: 90.5, createdByAdmin: false },
        ],
      });
      console.log(pw ? "Demo üye oluşturuldu (+905550000001, şifre: SEED_MEMBER_PASSWORD)." : "Demo üye davetli olarak oluşturuldu (SEED_MEMBER_PASSWORD yok).");
    }
  }

  console.log(
    `Seed tamamlandı: ${services.length} hizmet, ${trainers.length} eğitmen (yer tutucu), ${plans.length} paket, ` +
      `${classTypes.length} ders tipi, ${createdSessions} yeni ders, ${faqs.length} SSS, ${posts.length} yazı.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
