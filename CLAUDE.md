@AGENTS.md

# Demirezen Gym — Kurumsal Web + Üye Portalı + Yönetim Paneli

Atakum/Samsun'daki Demirezen Gym fitness salonu için profesyonel, hatasız, güvenli full-stack site. Alan adı **demirezengym.com**. Tüm arayüz metinleri **Türkçe**; kod İngilizce, açıklayıcı yorumlar Türkçe.
Proje sahibi (Kıyı Medya) her altyapı kararını onaylar — yeni ücretli servis, yeni altyapı bileşeni, yeni npm bağımlılığı (küçük yardımcılar hariç) veya mimari değişiklik eklemeden önce dur ve raporla.
**Referans uygulama:** `~/Desktop/web/yarenyilmazdkt` aynı yığında canlıda çalışan projemiz. Auth, oturum, 2FA, hız sınırı, IP özeti, e-posta, Dockerfile, deploy betiği için ÖNCE oradaki kodu oku ve uyarlayarak kullan — tekerleği yeniden icat etme.

## Stack (kararlaştırıldı, değiştirme)
- Next.js 16 (App Router, `src/`, TypeScript strict, Turbopack, `cacheComponents: true`) — **eğitim verindeki Next'ten farklı**: kod yazmadan önce `node_modules/next/dist/docs/` içindeki ilgili rehberi oku (`middleware` → `proxy.ts`; caching `"use cache"` + `cacheTag`/`cacheLife`; `params`/`searchParams` Promise; `updateTag`/`revalidateTag` farkı).
- Tailwind CSS v4 (token'lar `src/app/globals.css` `@theme` içinde — yeni renk uydurma).
- PostgreSQL 16 + Prisma 7 (`prisma.config.ts`, client `src/generated/prisma`, `@prisma/adapter-pg`). Şema `prisma/schema.prisma`; değişiklik = `pnpm prisma migrate dev --name <ad>`.
- zod v4 · bcryptjs (cost 12) · sharp (görsel işleme) · react-markdown (ham HTML kapalı) · Resend/SMTP (Yaren'deki `email.ts` kalıbı) · vitest + Playwright (+ @axe-core/playwright).
- Paket yöneticisi **pnpm**. Yerel DB: `demirezen_dev` (testler: `demirezen_test`), bağlantı `.env`'de.

## Tasarım dili (2026-12-20 ATLETİK — müşteri üç seçenekten bunu seçti)
2026-12-02 "Kurumsal" düzeni bitti (git geçmişinde). Yön: **siyah / kırık beyaz ritim, siyah-beyaz fotoğraf, el yazısı + dev Anton başlık, fırça kenar**.
- **Kapsam:** yalnızca public site. `SiteShell` `.site-theme` sınıfını taşır; renk, köşe, font ve buton farkları `globals.css` sonundaki bu sınıftan gelir. Panel ve üye alanı aynı `components/ui/**` bileşenlerini varsayılan (Inter, yuvarlak) değerlerle kullanır → ortak bileşende kalıcı stil değiştirme, `.site-theme` değişkenini değiştir. `document.body`'ye portal açan site bileşeni sınıfı kendisi taşımalı (ör. mobil menü).
- Renk: siyah `ink-950`, kırık beyaz `ink-50` (#F5F5F0), `red-600` vurgu/buton. Köşe yok, gölge yok, 2px siyah çerçeve.
- Başlık = `Eyebrow` (kırmızı el yazısı, `font-script`, Kaushan) + `font-display` (Anton, büyük harf, satır 1.15; `text-5xl sm:text-7xl`). Başlık içinde kırmızı kelime kullanma.
- Siyah↔açık geçişte `Brush` (`components/site/brush.tsx`); açık zeminde `dots`; fotoğraflar `photo-bw` (**dönüşüm ve galeri fotoğrafları renkli kalır**). İç sayfa başlığı `PageHero` + `HeroBackdrop` (hizmet kapağı).
- Açılış: el yazısı satırlar `HERO_DEFAULTS.script`; büyük başlık, slogan ve görsel panelden ("her gün daha" satırı yalnızca varsayılan "Güçlü antrenman" başlığıyla görünür).
- Üye/topluluk sayısı gerçek rakam gelene kadar yazılmaz.
- **Kurucu Gökhun Demirezen /egitmenler'de ve /hakkimizda "Hakkımda" bölümünde** (2026-12-25 müşteri isteği: kurucunun kendi profili + salonu anlatan kısım; `components/site/founder.tsx`, metin/söz panel Ayarlar → Kurucu, fotoğraf/sertifika unvanında "Kurucu" geçen eğitmenden). Ana sayfa, açılış, galeri, program testi sonucu kişi göstermez. Galeri menüden çıkarıldı (salon fotoğrafları gelince geri).
- Yalnızca ince giriş animasyonları, `prefers-reduced-motion`.
- Logo dosyası yok → `src/components/site/logo.tsx` yazı-logo (Anton, italik).
- Görseller: stok insan fotoğrafı YOK. Hizmet/hero görselleri proje sahibinin ilettiği ekipman görselleri (`design-assets/hizmetler/`).
- Erişilebilirlik: WCAG AA kontrast, klavye, görünür focus, anlamlı alt metin, `aria-describedby`. Mobil öncelikli; 360px'te yatay kaydırma yok.

## Gerçek bilgiler (Instagram @demirezengym, 2026-11-25)
- Spor Salonu/Fitness Merkezi. Adres: Körfez, Çilingiroğlu Cd. No:12/A, 55270 Atakum/Samsun.
- Hizmetler: Fitness · Vücut Geliştirme · Reformer Pilates · Müsabaka Hazırlığı · Fizyoterapi · Sporcu Beslenmesi · Crossfit. PT (kişisel antrenör) hizmeti var.
- ~1.4K Instagram takipçisi. Salon içi: siyah tavan, turuncu/kırmızı ve mavi LED şeritler, modern ekipman.
- **Kurucu (2026-11-29, Instagram @gokhun_demirezen biyografisi):** Gökhun Demirezen — Kurucu & Baş Antrenör; 2021 Türkiye Vücut Geliştirme Şampiyonu (100 kg); G.O.P. Üniversitesi Spor Bilimleri Fakültesi; 3. Kademe Vücut Geliştirme ve Fitness Antrenörü; 3. Kademe Güreş Antrenörü. Bunların ötesinde unvan/başarı uydurma.
- **Fotoğraflar:** `design-assets/gokhun/instagram/` (kendi Instagram paylaşımları, orijinal çözünürlük) ve `design-assets/gokhun/islenmis/` (hero dekupesi macOS Vision ile, portre 4:5). Siteye aktarım: `pnpm import:brand` (idempotent; hero, istatistikler, hakkımızda, kurucu profili, galeri; yer tutucu eğitmenleri gizler). Stok fotoğraf hâlâ YASAK.
- Telefon, saatler, fiyatlar, diğer eğitmen adları: BİLİNMİYOR → seed'de açıkça yer tutucu (panelden düzenlenecek). Uydurma kişi adı/fiyat yazma; "Fiyat için arayın" ve "Eğitmen 1" gibi açık yer tutucular kullan.
- Fizyoterapi/beslenme sağlık iddiası içerebilir: "garanti", "kesin sonuç", "en iyi" gibi ifadeler yok; dönüşüm hikâyelerinde "sonuçlar kişiden kişiye değişir" notu.

## Farklılaştıran özellikler (kapsamın kalbi)
1. **Sana Uygun Program testi** (`/program-testi`): 6 adımlı (QuizAnswers) tek-soru-tek-ekran sihirbaz, ilerleme çubuğu, geri dön. Sonuç anında (kişisel veri istemeden): başlık, haftalık plan, eşleşen hizmet/eğitmen/paket. Altında "Bu programla ücretsiz deneme günü al" → `requestTrial` (source=QUIZ, context=answers). Eşleştirme mantığı saf fonksiyon `src/lib/quiz.ts` (tag skorlama), birim testli.
2. **Dönüşüm galerisi** (`/donusumler`): sürüklenebilir önce/sonra karşılaştırma slider'ı (klavye ile de: ok tuşları), etiket filtresi. Yayın için panelde açık rıza onayı şart.
3. **Hesaplayıcılar** (`/hesaplayicilar`): VKİ, günlük kalori + makro (Mifflin-St Jeor, aktivite katsayısı, hedef), 1RM (Epley + Brzycki ortalaması, % tablosu). Anında istemcide hesaplanır; formüller `src/lib/calculators.ts` (saf, FE ve BE ortak, birim testli). "Sonucu e-postama gönder" → `sendCalculatorReport` (sunucu yeniden hesaplar).
4. **Arkadaşını getir**: her üyenin kodu ve `/davet/<kod>` paylaşım sayfası ("<Ad> seni Demirezen'e davet ediyor" + arkadaş avantajı + deneme formu, kod gizli alanda). Aday üye yapılınca ödül EARNED; personel "verildi" işaretler. Üye portalında kod, WhatsApp ile paylaş butonu, sayaçlar.
5. **Üye portalı** (`/uye`): salon panelden üye açar → davet linki (WhatsApp `wa.me` hazır mesaj / e-posta) → üye şifre belirler. Portal: üyelik kalan gün halkası, ilerleme takibi (kilo/ölçü grafiği — kütüphanesiz SVG, fotoğraf, ilk kayda göre fark), ders programı ve rezervasyon, rezervasyonlarım, davet kodu, profil/şifre. Ödeme YOK (salonda).
6. **Ders programı** (`/ders-programi`): haftalık ızgara (mobilde gün sekmeleri), kalan kontenjan; üye girişliyse rezervasyon.

## Sayfalar
Public `src/app/(site)/`: `/` · `/hakkimizda` · `/hizmetler` · `/hizmetler/[slug]` · `/egitmenler` · `/egitmenler/[slug]` · `/paketler` · `/ders-programi` · `/program-testi` · `/donusumler` · `/hesaplayicilar` · `/galeri` · `/blog` · `/blog/[slug]` · `/ucretsiz-deneme` · `/davet/[kod]` · `/iletisim` · `/kvkk` · `/gizlilik-politikasi` · `/cerez-politikasi` · `not-found`.
Ana sayfa bölümleri: Hero (referans düzeni) → kısa değer önerisi + kayan hizmet şeridi (marquee) → Hizmetler → Program testi CTA bandı (kırmızı) → Dönüşümler önizleme → Paketler → Eğitmenler → Ders programı önizleme → Yorumlar → Hesaplayıcılar kartı → Blog → SSS → İletişim/harita + deneme formu. Sabit "Ücretsiz Deneme" + WhatsApp yüzen butonu.
Üye `src/app/(uye)/uye/`: `/uye/giris` · `/uye/davet/[token]` · `/uye/sifremi-unuttum` · `/uye/sifre-sifirla/[token]` · `/uye` (özet) · `/uye/ilerleme` · `/uye/dersler` · `/uye/rezervasyonlarim` · `/uye/davet-et` · `/uye/profil` · `/uye/foto/[id]` (route handler, özel foto).
Panel `src/app/(panel)/panel/`: `/panel/giris` (+2FA) · `/panel` (özet: yeni adaylar, bitmek üzere üyelikler (7 gün), bugünkü dersler, dönüşüm oranı) · `/panel/adaylar` (liste/filtre/durum/not/“üyeye dönüştür”) · `/panel/uyeler` (+ yeni, detay: üyelikler, ilerleme, rezervasyonlar, davet linki üret/yeniden gönder, dondur) · `/panel/dersler` (ders tipleri + oturumlar, haftalık tekrar oluştur, yoklama) · `/panel/referanslar` · `/panel/icerik/hizmetler|egitmenler|paketler|donusumler|yorumlar|sss|galeri` · `/panel/blog` (markdown editör + canlı önizleme + medya ekle) · `/panel/medya` (kütüphane: yükle, alt metin, kullanım yerleri, sil) · `/panel/ayarlar` (site ayarları, hero, istatistikler, saatler, referans ödülü — OWNER) · `/panel/personel` (OWNER) · `/panel/hesap` (şifre, 2FA).
SEO: her sayfada `metadata`, `sitemap.ts`, `robots.ts` (`/panel`, `/uye` disallow), JSON-LD (`ExerciseGym` + `LocalBusiness`, blogda `BlogPosting`), OG görseli (`opengraph-image.tsx`), yerel anahtar kelimeler (Atakum spor salonu, Samsun reformer pilates, Samsun PT…).

## Klasör sahipliği (ajanlar arası çakışmayı önler — dışına çıkma, gerekiyorsa raporla)
- **Backend**: `prisma/**`, `prisma.config.ts`, `src/lib/**` (db, auth, member-auth, session, rate-limit, ip, email, validation, media, quiz, calculators, time, slug, phone), `src/server/**` (sözleşme dosyalarının GÖVDELERİ — imzalar sabit), `src/proxy.ts`, `src/app/(panel)/**`, `src/components/panel/**`, `src/app/media/**` ve `src/app/(uye)/uye/foto/**` (route handler'lar), `scripts/**`, `Dockerfile`, `docker-compose*.yml`, `deploy/**`, `.env.example`.
- **Frontend**: `src/app/(site)/**`, `src/app/(uye)/**` (foto route hariç), `src/components/site/**`, `src/components/member/**`, `src/components/ui/**` (paylaşılan Button/Input/Field/Select/Textarea/Modal/Badge — panel de kullanır), `src/components/markdown.tsx`, `src/app/layout.tsx`, `sitemap.ts`, `robots.ts`, `opengraph-image.tsx`, `not-found.tsx`, `error.tsx`, `src/content/**` (statik metinler, KVKK metinleri, quiz soru metinleri), `public/**`.
- **Güvenlik**: `next.config.ts` (güvenlik başlıkları/CSP), `docs/security/**`. Aktif sömürülebilir açıkta en küçük kapatıcı yamayı her yerde yapabilir — raporunda dosya/satır belirtir.
- **Test**: `tests/**`, `vitest.config.ts`, `vitest.integration.config.ts`, `playwright.config.ts`, `docs/test-report.md`.
- Orkestratör: `CLAUDE.md`, `src/app/globals.css`, `src/server/queries/types.ts` (sözleşme), `docs/STATE.md`.

## FE ↔ BE sözleşmesi
Tipler: `src/server/queries/types.ts`. İmzalar (STUB gövdelerle hazır — FE hemen kullanabilir):
- `src/server/queries/public.ts` — site ayarları, hizmet, eğitmen, paket, blog, dönüşüm, yorum, SSS, galeri, ders programı, davet eden.
- `src/server/actions/public.ts` — `requestTrial`, `sendContactMessage`, `getQuizResult`, `sendCalculatorReport`.
- `src/server/queries/member.ts` — üye portalı okumaları.
- `src/server/actions/member.ts` — üye giriş/davet/şifre/ilerleme/rezervasyon/profil.
Kurallar: Public sayfalar Prisma'yı doğrudan import ETMEZ. İçerik okumaları `"use cache"` + `cacheTag`; panel mutasyonları ilgili tag'i geçersiz kılar. Üye verisi önbelleklenmez. Formlar `useActionState`; JS kapalıyken de gönderilebilir. Hata metinleri Türkçe, kullanıcı dostu.
`src/lib/calculators.ts` ve `src/lib/quiz.ts` saf modüllerdir (server-only DEĞİL) — FE istemcide `calculators.ts`'i import edebilir.

## Güvenlik gereksinimleri (pazarlık konusu değil)
- **Panel**: DB oturumu, çerez `__Host-dg_admin` (HttpOnly, Secure prod, SameSite=Lax, Path=/), 32 bayt token, DB'de SHA-256. 8 saat kayan süre. TOTP 2FA (OWNER için zorunlu, kurulmadıysa ilk girişte kurulum ekranı) + kurtarma kodları. Rol: OWNER/STAFF — STAFF ayarlar/personel/medya silme yapamaz.
- **Üye**: ayrı çerez `__Host-dg_member`, 30 gün kayan. Telefonla giriş (E.164 normalize). Davet token 7 gün, sıfırlama 1 saat, tek kullanımlık, DB'de SHA-256. Şifre ≥ 8 karakter, yaygın şifre kontrolü (küçük liste).
- `proxy.ts` yalnızca iyimser yönlendirme; **her panel/üye sayfası ve her server action sunucu tarafında `requireAdmin(role?)` / `requireMember()`** çağırır. Üye yalnızca KENDİ verisine erişir (her sorguda `memberId = session.memberId` — IDOR testi zorunlu).
- Giriş: IP + kimlik bazlı hız sınırı, 5 hatada 15 dk kilit, numaralandırmayı önleyen genel mesaj, bcrypt ile sabit zaman (kullanıcı yoksa sahte hash karşılaştırması).
- Tüm girdiler zod; uzunluk sınırları. Public formlar: honeypot + IP başına hız sınırı (ör. 5/10dk) + KVKK açık rıza zorunlu; ticari ileti onayı AYRI ve isteğe bağlı.
- **Dosya yükleme**: uzantıya değil **sihirli baytlara** göre tür tespiti; izinli: JPEG/PNG/WebP/HEIC(→webp)/MP4/WebM. Görsel ≤ 10 MB, video ≤ 100 MB (panel), üye foto ≤ 8 MB. Görseller sharp ile yeniden kodlanır (EXIF/GPS silinir, 640/1280/1920 WebP varyantları). SVG YASAK. Dosya adı sunucuda üretilir (cuid), kullanıcı adı yol olarak kullanılmaz. Diskte `UPLOAD_DIR/public/...` ve `UPLOAD_DIR/private/...` ayrı.
- `/media/[...key]`: yalnızca `public/` altı, yol geçişi engelli, Range desteği (video), `Cache-Control: public, max-age=31536000, immutable`, `X-Content-Type-Options: nosniff`. Özel foto: `/uye/foto/[id]` sahiplik/personel kontrolü, `Cache-Control: private, no-store`.
- Rezervasyon yarışı: transaction içinde kapasite sayımı + `@@unique([sessionId, memberId])`; aynı anda son yere iki istek → biri başarısız (test zorunlu).
- Markdown: ham HTML kapalı; linkler `rel="noopener noreferrer"`, yalnızca http/https/mailto/tel/göreli. `::video[id]` dışında özel sözdizimi yok.
- Başlıklar: CSP, HSTS, nosniff, Referrer-Policy, Permissions-Policy, frame-ancestors 'none'. Harita için frame-src yalnızca `https://www.google.com`.
- Ham IP saklanmaz (`IP_HASH_SALT` ile SHA-256). Sağlık detayı istenmez; ilerleme fotoğrafları özel. Hata yanıtları iç detay sızdırmaz. Gizliler yalnızca env'de.
- KVKK saklama: dönüşmeyen adaylar 12 ay, sonra silinir (`scripts/retention.ts`, günlük). Üye silinince özel fotoğrafları diskten de silinir.

## Zaman
Saklama UTC; gösterim ve girişler `Europe/Istanbul`. `Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul" })`. Para: kuruş (Int) saklanır, `Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 })`.

## Yayın (deploy)
Ortak VPS (`ssh askar`, Yaren Yılmaz + mailcow ile paylaşımlı, 1 CPU, ~1 GB boş RAM): nginx + certbot (webroot), `/opt/demirezengym`, konteyner adları `demirezengym-*`, uygulama `127.0.0.1:3520`, kendi Postgres'i (mem_limit 256m), uygulama mem_limit 384m. İmaj sunucuda DERLENMEZ: `deploy/sunucu/gonder.sh` (Yaren'den uyarlanır) Mac'te colima ile linux/amd64 derler, ssh ile `docker load`. Yüklemeler bind-mount `/opt/demirezengym/uploads` → konteyner `/app/uploads`; nginx `/media/` için Next'e proxy (ileride alias'a çevrilebilir). nginx `client_max_body_size 110m`. Sunucuya dokunan her adım proje sahibinin onayıyla yapılır.

## Komutlar
`pnpm dev` · `pnpm build` · `pnpm lint` · `pnpm typecheck` · `pnpm test` (vitest) · `pnpm test:e2e` · `pnpm prisma migrate dev` · `pnpm db:seed`

## Bitti tanımı
`pnpm lint`, `pnpm typecheck`, `pnpm test` ve `pnpm build` hatasız. Yeni sayfalar tarayıcıda (1440 + 375px) kontrol edilmiş. Raporda: yapılanlar, değişen dosyalar, bilinen eksikler, diğer ajanlardan talepler.
