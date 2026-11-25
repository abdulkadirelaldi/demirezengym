# Test Raporu — QA-01 (2026-11-25)

Kapsam: birim + entegrasyon (vitest, `demirezen_test`), E2E (Playwright, **test DB'ye karşı alınmış prod build**, desktop 1440 + mobile 375), axe erişilebilirlik, güvenlik regresyonları (SEC-01 `docs/security/audit-2026-11.md` senaryoları dahil), Lighthouse.
Ürün koduna dokunulmadı. Bulunan hatalar kırmızı test (veya `it.fails` / `it.skip`=fixme) olarak bırakıldı ve aşağıda sahibine atandı.

## 1. Sonuç özeti

| Komut | Sonuç |
|---|---|
| `pnpm lint` | ✅ 0 hata, 0 uyarı |
| `pnpm typecheck` | ✅ |
| `pnpm test` (vitest, 21 dosya) | ✅ **385 geçti**, 2 beklenen hata (`it.fails` — BUG-02, BUG-03), 2 fixme (`it.skip` — A-02, A-11) |
| ├ unit (11 dosya) | 274 geçti, 1 beklenen hata |
| └ integration (10 dosya) | 111 geçti, 1 beklenen hata, 2 fixme |
| `pnpm test:e2e` (Playwright, 154 test, 2,4 dk + build) | ❌ **86 geçti, 50 başarısız, 18 atlandı** (veri değiştiren akışlar yalnızca desktop'ta). 50 başarısızın 48'i axe a11y (§5, A11Y-01…05), 2'si BUG-01 (JS kapalı) ve BUG-04 (10 MB foto). Bunların dışında kırmızı test yok. |

Önceki durum: 9 dosya / 84 test → şimdi 21 vitest dosyası / 389 test + 6 Playwright spec dosyası.

## 2. Test altyapısı

- **Test veritabanı:** `tests/setup/test-db.ts` → `.env`'deki `DATABASE_URL`'in veritabanı adı `demirezen_test` yapılır (`TEST_DATABASE_URL` ile ezilebilir). Adı `_test` ile bitmeyen DB'ye bağlanmayı **reddeder** → `demirezen_dev` kirlenemez (koşu sonrası dev DB'de `QA %`/`E2E %` kayıt sayısı 0 doğrulandı).
- **Hazırlık:** `pnpm test:db` (= `prisma migrate deploy` + `prisma db seed`, ikisi de idempotent). vitest `integration` projesi ve Playwright `global-setup` bunu otomatik çalıştırır (`SKIP_DB_PREPARE=1` ile atlanır).
- **vitest:** `vitest.config.ts` iki proje: `unit` (DB yok) ve `integration` (globalSetup + `tests/setup/next-mocks.ts`: `next/headers`, `next/cache`, `next/navigation`, `next/server.after` taklitleri; çerez/başlık bağlamı `tests/helpers/request-context.ts`). Server action'lar ve route handler'lar doğrudan çağrılır. Veri yardımcıları `tests/helpers/fixtures.ts` (işaretler: telefon `+90554…`, ad `QA …`, slug `qa-…`; `cleanupQa()`).
- **E2E:** `playwright.config.ts` → `tests/e2e/serve.sh`: test DB hazırlanır → `NODE_ENV=production pnpm build` (cacheComponents derleme anında DB okur, bu yüzden test DB'ye karşı) → standalone kopyası `$TMPDIR/demirezengym-e2e-server` → `:3100`. `APP_URL=http://localhost:3100`, `UPLOAD_DIR=$TMPDIR/demirezengym-e2e-uploads`, e-posta sağlayıcıları **kapalı** (testler gerçek e-posta göndermez).
  - `global-setup`: OWNER'a bilinen TOTP sırrı yazılır (AES-256-GCM, uygulamayla aynı biçim, yalnızca test DB), E2E STAFF kullanıcısı oluşturulur, **panel oturumu bir kez şifre + `otpauth` ile üretilen gerçek TOTP koduyla** açılır ve `test-results/.auth/panel.json`'a kaydedilir (TOTP tekrar oynatma koruması aynı 30 sn adımında ikinci girişi reddettiği için paralel worker'lar bu ortak oturumu kullanır). Atlatma kodu kullanılmaz.
  - Kimlik bilgileri yalnızca `.env`'den okunur (rapora yazılmadı). `global-teardown` E2E kayıtlarını siler.
- **Tek komut:** `pnpm test` (unit+integration) · `pnpm test:unit` · `pnpm test:integration` · `pnpm test:e2e` · `pnpm test:all`. Mevcut sunucuyla: `E2E_REUSE_SERVER=1 pnpm test:e2e`.
- Not: `@playwright/test` 1.65 chromium-1255 istiyor; `pnpm exec playwright install chromium` ile indirildi (npm bağımlılığı değil).

## 3. Kapsam matrisi

| Özellik | Birim | Entegrasyon | E2E |
|---|---|---|---|
| Hesaplayıcılar (VKİ sınırları 18,5/25/30, Mifflin erkek/kadın, Epley/Brzycki, uç/geçersiz girdi) | ✅ calculators*.test | ✅ sendCalculatorReport sunucu yeniden hesaplar, manipüle sonuç yok sayılır / tür değişikliği reddedilir | ✅ 3 sekme doğru sonuç + rapor formu |
| Program testi (her hedef, daysPerWeek, injury→rehab) | ✅ quiz-matrix (69) | ✅ getQuizResult (yayından kaldırılan hizmet önerilmez, hız sınırı 30/10dk) | ✅ klavye ile 6 adım → QUIZ aday → panelde görünür |
| Telefon / slug / zaman / üyelik / davet kodu / dosya türü | ✅ lib-edge (sabit hat reddi, Türkçe slug, İstanbul gün sınırı, dondurma, 10k kod çakışma, SVG/HTML/polyglot) | — | — |
| zod şemaları (uzunluk, honeypot, KVKK, ayrı ticari onay) | ✅ validation.test | ✅ requestTrial rızasız red / honeypot sessiz başarı kayıt yok | ✅ form hataları `aria-invalid` + `aria-describedby` |
| Deneme formu, hız sınırı | — | ✅ IP 5/10dk, telefon 5/gün | ✅ JS açık ✅ · JS kapalı ❌ BUG-01 |
| Arkadaşını getir | ✅ kod üretimi | ✅ PENDING; pasif/davetli/kendi kodu/kapalı sistem → ödül yok; convert → EARNED → GIVEN | ✅ /davet/DEMRZN → PENDING → panelde dönüştür → EARNED |
| Public sorgular yalnızca yayında olanlar | — | ✅ taslak blog, rızasız/taslak dönüşüm, gizli hizmet/eğitmen/paket/SSS/yorum/galeri sızmıyor; iç alan yok | ✅ hizmet yayından kaldır → listeden/detaydan çıkar |
| Üye akışları | — | ✅ davet tek kullanım + eşzamanlı kabul, süre dolumu, eski davet geçersiz, sıfırlama tüm oturumları kapatır, 5 hata/15 dk kilit, genel mesaj, oturum sabitleme, şifre değişimi diğer oturumları kapatır | ✅ panelde üye → davet → şifre → portal → 2 ölçüm (grafik) + 2 MB/7 MB foto → rezervasyon/iptal → profil → davet-et → çıkış |
| Rezervasyon | — | ✅ kapasite 3 / 6 eşzamanlı, aynı üye çift istek, iptal 2 saat sınırı (tam 2 saat izinli), bitmiş/dondurulmuş/üyeliksiz/kapalı, iptal edilmiş/pasif/geçmiş ders, public kontenjan | ✅ |
| IDOR | — | ✅ A, B'nin rezervasyonunu iptal / kaydını silemez / fotoğrafını göremez (404); oturumsuz 401; personel 200; gizli `id` alanı yok sayılır | ✅ /uye/foto/<başkası> 404, oturumsuz 401 |
| Panel yetki | — | ✅ oturumsuz/sahte çerez/pasif kullanıcı/üye çerezi → /panel/giris; STAFF → OWNER eylemleri (ayarlar, personel oluştur/güncelle-kendini yükseltme, medya sil, üye sil, 2FA sıfırla) → /panel?yetki=yok, DB değişmez; 2FA'sız OWNER → kurulum; gerçek TOTP giriş, replay reddi | ✅ giriş + TOTP |
| Önbellek geçersizleme | — | ✅ posts/settings/services/schedule etiketleri | ✅ blog yayınla → public'te hemen; taslağa al → 404; hero başlığı → ana sayfada hemen |
| Medya | ✅ sihirli bayt | ✅ yol geçişi 9 vaka, Range 206/416 (`-0`, `5-2`, `0-1,3-4`, `0-0`→1 bayt), Origin yok/yabancı 403, oturumsuz 401, 2FA'sız OWNER 403, SVG/HTML 415, mp4 `video/mp4`+nosniff, EXIF silinir | ✅ panel kütüphanesi görsel + mp4 → Range 206, SVG 415, yabancı Origin 403 |
| Retention | — | ✅ 12 ay+ dönüşmeyen aday (ve ödülü) silinir, dönüşmüş/yeni kalır, süresi dolmuş oturum, tmp dosya, üye durum eşitleme, log'da kişisel veri yok | — |
| Güvenlik render | ✅ safeNextPath 22 yük × 2 taban, markdown XSS (javascript:/tab/entity/data:/ham HTML), JSON-LD `</script>` kaçışı | — | ✅ başlıklar, açık yönlendirme (panel + üye), CSRF (yabancı Origin ile yeniden gönderilen server action reddedilir) |
| SEO | — | — | ✅ 20 sayfa 200 + benzersiz başlık + açıklama + og + tek h1, 404, robots/sitemap, JSON-LD (ExerciseGym/LocalBusiness/BlogPosting) |
| Görünüm | — | — | ✅ 360/375/1440 yatay taşma yok, hero, mobil menü klavye (odak tuzağı, Esc) |
| Erişilebilirlik (axe) | — | — | ❌ §5 |

## 4. Bulunan hatalar

| ID | Ciddiyet | Sahip | Konum | Özet |
|---|---|---|---|---|
| BUG-01 | ORTA | Frontend (+Backend) | `src/components/site/forms/lead-form.tsx` (useActionState) / cacheComponents | **JS kapalıyken form gönderimi sonrası sayfa boş.** Kayıt oluşuyor ama yanıt HTML'inin tamamı `<div hidden>` içinde, akış betikleri olmadan gösterilmiyor; kullanıcı onay görmüyor. Yeniden üretim: JS kapalı tarayıcı → `/ucretsiz-deneme` → formu doldur → gönder → `body.innerText === ""`. Beklenen: "Talebin alındı" görünür (CLAUDE.md: "JS kapalıyken de gönderilebilir"). Öneri: JS'siz (MPA) gönderimde (istekte `next-action` başlığı yoksa) action'ın statik bir teşekkür sayfasına `redirect` etmesi, ya da sonuç alanının Suspense dışındaki statik kabukta render edilmesi. Test: `flows.spec.ts` "JS KAPALI". |
| BUG-04 | ORTA | Frontend | `src/components/member/progress-form.tsx` (istemci boyut kontrolü yok); SEC A-09 ile aynı kök | **≈10 MB foto → tüm portal "Bir sorun oluştu" ekranına düşüyor**, girilen ölçümler kayboluyor. 9 MB gövde sınırı 413 → istemciye 500. 8–9 MB arası doğru: "Fotoğraf en fazla 8 MB olabilir." Beklenen: satır içi hata, form korunur. Öneri: `file.size > 8 MB` ise gönderimi istemcide engelle + `fe.photo` göster. Test: `member-panel.spec.ts` "üye fotoğrafı". |
| A11Y-01 | CİDDİ (axe) | Frontend | `src/components/site/logo.tsx:34` | `label-content-name-mismatch` **tüm public sayfalarda**: bağlantı `aria-label="Demirezen Gym — ana sayfa"`, görünen metin "DEMİREZEN GYM" (İ → i̇ eşleşmiyor). Öneri: aria-label'ı kaldırıp görünür metne `<span class="sr-only"> — ana sayfa</span>` ekle. |
| A11Y-02 | CİDDİ | Frontend | `src/components/site/plan-card.tsx:23` | Paket dönem etiketi `text-red-600` açık zeminde (#efeff0) 4,17:1 < 4,5. Açık zeminde `text-red-700` kullan. (/, /paketler) |
| A11Y-03 | CİDDİ | Frontend | `src/components/site/schedule-view.tsx:88` | Gün sekmesindeki tarih `opacity-75`: kırmızı aktif sekmede 3,18:1, açık zeminde 4,37:1. Opaklığı kaldır. (/, /ders-programi) |
| A11Y-04 | CİDDİ | Frontend | `src/components/site/footer.tsx:21` | Dekoratif dev "DEMİREZEN" yazısı `aria-hidden` ama metin olduğu için axe kontrast hatası (1,04:1; mobilde görünür alana giriyor, tüm sayfalar). Öneri: SVG `<text>` / CSS `content` ile çiz. |
| A11Y-05 | CİDDİ | Frontend | `src/components/site/home/sections.tsx:236`, `src/components/site/schedule-view.tsx:71` | Boş durum metinleri (`text-ink-500` açık zeminde, `text-current/55`) kontrastı yetersiz. |
| A11Y-06 | ORTA (LH) | Frontend | `src/components/site/cards.tsx:97` | /blog'da `heading-order`: h1'den sonra h3 (kart başlığı). h2 kullan veya bölüm başlığı ekle. |
| BUG-02 | DÜŞÜK | Frontend | `src/components/markdown.tsx:16` | `safeUrl` önce `defaultUrlTransform` çağırıyor; o `tel:`'i boşaltıyor → `[Ara](tel:+90…)` düz metne dönüşüyor (CLAUDE.md tel'e izin veriyor). Öneri: `tel:` önekini `defaultUrlTransform`'dan önce kabul et. Test: `security-render.test.ts` (`it.fails`). |
| BUG-05 | DÜŞÜK | Frontend | `public/` / `src/app/icon.*` | `/favicon.ico` 404 → Lighthouse "errors-in-console" (Best Practices 96). |
| BUG-03 | BİLGİ | Backend | `src/server/queries/public.ts:167` | `publishedPostWhere` `publishedAt <= now` kontrol etmiyor; ileri tarihli yazı listelenir. Panel ileri tarih atamadığı için bugün tetiklenemez. Test: `public-queries.test.ts` (`it.fails`). |
| OBS-1 | BİLGİ | Backend | `src/lib/quiz.ts` | rehab + sakatlık: fizyoterapi ve reformer-pilates eşit skor (7,5); eşitlikte sortOrder → pilates önce. Kas/kuvvet hedefi + sakatlıkta fizyoterapi hiç önerilmiyor. İstenirse `limitation=injury` için fizyoterapiye bonus. |
| OBS-2 | BİLGİ | — | Next server action | `Origin` başlığı **hiç yoksa** server action kabul ediliyor (yabancı Origin → 500 reddi doğru). Tarayıcılar karşı köken POST'ta Origin gönderdiği ve çerez SameSite=Lax olduğu için sömürülebilir değil. |
| OBS-3 | BİLGİ | Frontend | ana sayfa | HTML 448 KB (gzip 49 KB) — satır içi RSC yükü büyük. |
| OBS-4 | BİLGİ | Güvenlik | `next.config.ts` | Permissions-Policy'deki `browsing-topics`, `interest-cohort` Chromium'da "Unrecognized feature" konsol uyarısı (zararsız). |

Fixme (Backend düzeltmesi bekleniyor, SEC-01): `security-regressions.test.ts` — A-02 "40 MP üstü PNG reddi", A-11 "use cache fonksiyonu argüman doğrulaması".

## 5. Erişilebilirlik (axe-core, WCAG 2.1 A/AA, reduced-motion)

25 sayfa × 2 görünüm. Kritik/ciddi ihlal **0 olan**: yalnızca `/panel/giris` (desktop+mobile). Diğer tüm sayfalar A11Y-01 (logo, her sayfa) nedeniyle kırmızı; ek olarak A11Y-02/03/05 (/, /paketler, /ders-programi) ve mobilde A11Y-04 (footer). Logo düzeltmesi tek başına sayfaların çoğunu yeşile çevirir.

## 6. Performans (Lighthouse 12.8.2, mobil, prod build, yerel :3100)

| Sayfa | Perf | A11y | Best Pr. | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| `/` | **92–93** (4 koşu: 70 soğuk ilk koşu, sonra 92/93/92) | 97 | 96 | 100 | 3,3 s | 30 ms | 0 |
| `/program-testi` | 93 | 96 | 96 | 100 | 3,2 s | 30 ms | 0 |
| `/blog` | 93 | 94 ❌ | 96 | 100 | 3,2 s | 70 ms | 0 |

Hedefler: Perf ≥ 90 ✅ (sıcak), SEO 100 ✅, A11y ≥ 95 → `/blog` 94 ❌ (A11Y-01/02/06). LCP öğesi logo metni (font yüklemesi); LCP 3,2–3,3 s "iyi" sınırının (2,5 s) üstünde — Anton font preload/`font-display` gözden geçirilmeli. Best Practices 96: favicon 404 (BUG-05).

**Ana sayfa JS:** 10 chunk, 612 KB ham / **191 KB gzip** (`.next/static/chunks` toplam 1,2 MB).
