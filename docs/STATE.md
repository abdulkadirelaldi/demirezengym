# STATE — 2026-11-25

## Faz 0 — İskelet (orkestratör) ✅
Next 16 + Prisma 7 + Tailwind 4 kuruldu, şema + init migration, sözleşme tipleri + STUB'lar, CLAUDE.md.

## Faz 1 — Paralel inşa
| Ajan | Görev | Durum |
|---|---|---|
| Backend | BE-01: lib + auth (panel/üye) + medya + sözleşme gövdeleri + panel + seed + deploy | ✅ tamamlandı |
| Frontend | FE-01: public site + üye portalı UI | ✅ tamamlandı |

Entegrasyon: lint ✓ typecheck ✓ test 84/84 ✓ build ✓ (commit 4d87da2)

## Faz 2 — Denetim
| Güvenlik | SEC-01: tehdit modeli + kod denetimi + başlıklar | ✅ 0 kritik / 1 yüksek / 2 orta → hepsi kapatıldı |
| Test | QA-01: birim/entegrasyon/E2E/a11y | ✅ |

## Faz 3 — Düzeltme turu ✅ (2026-11-25)
BE-02 (sharp 0.35.5, görsel bellek koruması, sıfırlama zamanlaması, nginx sertleştirme, retention cron, quiz) + FE-02 (a11y 0 ihlal, JS'siz form, foto boyutu, favicon, markdown tel:, perf).
Doğrulama: lint ✓ · typecheck ✓ · vitest 398/398 ✓ · e2e 136/136 (+18 bilinçli atlanan mobil kopya) ✓ · pnpm audit --prod: 0 açık
Lighthouse mobil (prod): / 100·100·100·100 · /program-testi 92·100·100·100 · /blog 93·100·100·100
Not: e2e'de bir kez "hizmet yeniden yayınla" testi paralel koşuda flaky oldu (izole 3/3, tam paket 2. koşu geçti). Veri önbelleği zaman damgası render başlangıcı → yarışa karşı korumalı.
Not: /blog ve /program-testi LCP (lab) 3.1–3.3s; LCP öğesi yer tutucu siluet — gerçek görsellerle yayında tekrar ölç.

## Faz 4 — Yayın (kullanıcı onayı bekliyor)
- DNS: demirezengym.com + www → 187.77.66.202
- Sunucu: /opt/demirezengym, .env (sunucuda üretilecek sırlar), nginx conf + limit conf + certbot, saklama cron
- İçerik: logo, telefon/WhatsApp, saatler, fiyatlar, eğitmenler, hero görseli; KVKK metinleri hukukçu kontrolü

### Faz 4a — Önizleme (2026-11-29) ✅ yayında
- Alan adı demirezengym.com henüz ALINMADI (whois: no match). Kullanıcı Metunic hesabından alacak.
- Ara çözüm: https://demirezen.abdulkadirelaldi.com — şifresiz (2026-12-01 Basic Auth kaldırıldı) + `X-Robots-Tag: noindex` (`deploy/sunucu/nginx-onizleme.conf`).
- askar: /opt/demirezengym kuruldu (.env sırları sunucuda üretildi, APP_URL önizleme adresi), db + uygulama çalışıyor.
- Seed (NODE_ENV=production, OWNER = kullanıcının e-postası) + `pnpm import:brand` tünelden çalıştırıldı;
  import yerel UPLOAD_DIR'e yazdığı için dosyalar `rsync` ile /opt/demirezengym/uploads'a taşındı (chown 1001).
- İmaj içerik dolu DB ile yeniden derlendi (cacheComponents: build anındaki veri kabuğa girer).
- Önizleme ve panel ilk giriş bilgileri: kullanıcının Mac'inde `~/.config/aelaldi/demirezen-onizleme.txt` (repo dışında).
- DNS A kaydı eklendi, Let's Encrypt sertifikası alındı (bitiş 2027-02-27, certbot otomatik yeniler), nginx-onizleme.conf etkin. SMTP yok (e-posta gönderilmez).
- 2026-12-01: **Panel GEÇİCİ olarak şifresiz** (proje sahibinin isteği, müşteri sunumu): sunucu `.env` → `PANEL_SIFRESIZ=1`.
  /panel → ilk OWNER ile otomatik oturum, 2FA atlanır (src/lib/auth/open-panel.ts). Gerçek veri girilmeden ÖNCE
  `.env`'den silinip `docker compose up -d uygulama` yapılmalı.
- 2026-12-01: **Salon modülü KAPALI** (`src/lib/features.ts` → `SALON_MODULE_ACTIVE = false`; Maksigym'e göre yeniden
  tasarlanacak). Panel: Üyeler/Dersler/Referanslar menüde "Yakında", sayfalar bilgi kutusu; özet ve aday detayında üye/ders
  kısımları gizli. Site: Üye Girişi bağlantıları, ana sayfa ders programı, menüdeki Ders Programı gizli; /uye→/,
  /davet/*, /ders-programi → /ucretsiz-deneme (307). Adaylar açık. Not: e2e'deki üye/rezervasyon/davet senaryoları bu modda geçmez.

## Atletik tasarım tüm siteye uygulandı (2026-12-20) — dal `atletik`, YAYINDA DEĞİL
- Müşteri 2 numaralı tasarımı (Atletik) seçti. Ana sayfa + tüm iç sayfalar bu dile geçti; panel ve üye alanı aynı kaldı (bkz. CLAUDE.md "Tasarım dili").
- SSS yanıtları artık Markdown çiziliyor; "1.4K+ Topluluk" istatistiği kalktı (gerçek üye sayısı gelince panelden eklenir).
- Doğrulama: lint ✓ · typecheck ✓ · vitest 405/405 ✓ · 22 sayfa × 360/375/1024/1440: taşma, JS hatası ve ciddi axe ihlali yok.
  E2E public + a11y: kalan hatalar yalnızca salon modülü kapalıyken yönlenen /davet ve /ders-programi senaryoları. Yüklü Chrome ile: `E2E_CHANNEL=chrome`.
- Yerel önizleme: `pnpm build && bash scripts/yerel-onizleme.sh` → http://localhost:3530
- Yayın sırası: onay → `master`'a birleştir → sunucu DB yedeği → `deploy/atletik-icerik.sql` → `deploy/sunucu/gonder.sh` (build anında DB okunduğu için SQL önce).
- Yayından sonra: `/tasarim`, `/tasarim/2`, `/tasarim/3` ve `components/tasarim` kaldırılacak.

## SEO çalışması (2026-12-21) — dal `atletik`
- `src/lib/seo.ts` `pageMetadata()`: her sayfada başlık (marka her zaman içinde, ≤60), 110–160 karakter açıklama, canonical, eksiksiz Open Graph (url/tür/dil/görsel) ve X kartı. Kısa panel açıklamaları konumla tamamlanır.
- Başlıklar yerel aramaya göre yazıldı (ör. "Reformer Pilates – Atakum, Samsun", "Ücretsiz Deneme Günü – Atakum Spor Salonu").
- Yapısal veri: her sayfada ExerciseGym + WebSite @graph (hizmet kataloğu, kurucu, logo, görseller); detaylarda Service / Person (sertifikalar) / BlogPosting + BreadcrumbList.
- İçeriği boş Dönüşümler ve Galeri: noindex + site haritası dışında; ilk kayıt yayınlanınca kendiliğinden açılır.
- Site haritasında görseller; robots.txt'de /tasarim, /tesekkurler, /form-hatasi kapalı; manifest; Atletik paylaşım görseli (public/brand/og-fon.jpg).
- Sahiplik doğrulama: sunucu .env'ine GOOGLE_SITE_VERIFICATION / YANDEX_VERIFICATION / BING_VERIFICATION yazıp imajı yeniden derle.
- Hız (mobil, yavaş 4G + 4x CPU): LCP / 1,6 sn · /hizmetler 4,4 → 1,8 sn · CLS ≈ 0.
- Not: opengraph-image public/ dosyası okuduğu için standalone çıktısında da `public/` oluşur; kopyalama betikleri `public/.` ile birleştirir (Dockerfile COPY zaten birleştirir).

## Hakkımızda → "Hakkımda" kurucu bölümü (2026-12-25) — dal `atletik`
- Müşteri isteği: kurucunun kendi profili + salonu anlatan kısım. `components/site/founder.tsx`, /hakkimizda'da açılışın hemen altında, ardından mevcut "Biz kimiz?".
- Fotoğraf, unvan, sertifikalar, Instagram: unvanında "Kurucu" geçen eğitmen (`getFounder`). Metin + isteğe bağlı söz: panel Ayarlar → "Kurucu – Hakkımda" (`founderBody`, `founderQuote`; migration `20261225205657_founder_about`). Söz boşsa gösterilmez.
- Taslak metin `deploy/atletik-icerik.sql` sonunda (yalnız boşsa yazar) — yayında bu dosya zaten çalıştırılıyor; gonder.sh `migrate deploy` ile kolonları ekler. Metin bilinen gerçeklerden; Gökhun Bey kendi yazısını panelden koyabilir.

## YAYIN — demirezengym.com (2026-12-26)
- Alan adı Metunic'te (26.12 alındı). DNS: `@` ve `www` A → 187.77.66.202; Google doğrulama TXT'si. Metunic'in varsayılan posta kayıtları (MX/SPF/DMARC/DKIM CNAME) olduğu gibi bırakıldı.
- Sunucu: `/etc/nginx/sites-available/demirezengym.com` (repo dosyasıyla aynı), certbot webroot sertifikası. `.env` APP_URL=https://demirezengym.com (önceki .env yedeği `/root/demirezengym-env-onizleme.bak`).
- Önizleme demirezen.abdulkadirelaldi.com artık 301 → demirezengym.com (`deploy/sunucu/nginx-onizleme.conf`).
- Yayın öncesi DB yedeği `/opt/demirezengym/yedek/atletik-oncesi-20261226-0939.dump`; migration + `deploy/atletik-icerik.sql` uygulandı; `gonder.sh` ile dd88b6d yayında. /tasarim sayfaları kaldırıldı.
- Google Search Console: alan adı mülkü (Kadir'in hesabı) doğrulandı, sitemap.xml gönderildi, ana sayfa için dizine ekleme istendi.
- Açık: Google İşletme Profili (salon sahibi doğrular), Bing/Yandex, telefon/saat/fiyat, Gökhun Bey'in kendi "Hakkımda" metni.
