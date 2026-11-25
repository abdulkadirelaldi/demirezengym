# Demirezen Gym — Tehdit Modeli (SEC-01, 2026-11)

## Varlıklar
| Varlık | Gizlilik | Nerede |
|---|---|---|
| Üye kişisel verisi (ad, telefon, e-posta, doğum tarihi, hedef, ölçümler) | Yüksek (KVKK) | PostgreSQL `Member`, `ProgressEntry` |
| Üye ilerleme fotoğrafları | Çok yüksek (özel nitelikli veriye yakın) | `UPLOAD_DIR/private/**`, `/uye/foto/[id]` |
| Aday (lead) verisi + rıza kayıtları | Yüksek | `Lead` (ipHash tuzlu SHA-256) |
| Panel hesapları, oturumlar, TOTP sırları, kurtarma kodları | Kritik | `AdminUser` (TOTP AES-256-GCM, AAD=kullanıcı), `AdminSession` (SHA-256), `RecoveryCode` (SHA-256) |
| Üye oturumları, davet/sıfırlama token'ları | Yüksek | `MemberSession`, `MemberToken` (SHA-256, tek kullanımlık) |
| Site içeriği / itibar (blog, hizmet, ayarlar, medya) | Bütünlük önemli | DB + `UPLOAD_DIR/public/**`, "use cache" önbelleği |
| Sırlar: DATABASE_URL, IP_HASH_SALT, TOTP_ENC_KEY, SMTP/Resend | Kritik | Yalnızca env (`/opt/demirezengym/.env`, chmod 600); imaja gömülmez (BuildKit secret) |
| Paylaşımlı VPS kaynakları (1 CPU, ~1 GB RAM, disk; Yaren + mailcow) | Erişilebilirlik | mem_limit 384m/256m |

## Aktörler
- **Anonim ziyaretçi / bot**: public sayfalar, public server action'lar (`requestTrial`, `sendContactMessage`, `getQuizResult`, `sendCalculatorReport`), giriş/davet/sıfırlama uçları, `/media/**`.
- **Üye** (`__Host-dg_member`): yalnızca kendi verisi; ilerleme kaydı + foto yükleme, rezervasyon, profil.
- **STAFF** (`__Host-dg_admin`, 2FA isteğe bağlı): üyeler, adaylar, dersler, içerik, medya yükleme/alt metin; tüm üyelerin özel fotoğraflarını görebilir; üyeye davet/sıfırlama linki üretebilir (tasarım gereği güçlü rol).
- **OWNER** (2FA zorunlu): STAFF + site ayarları, personel, medya silme, üye silme (KVKK).
- **Sunucu/altyapı**: aynı VPS'teki diğer uygulamalar, nginx, Docker; geliştirici Mac (imaj derleme, DB tüneli).

## Güven sınırları
1. İnternet → nginx (TLS sonlandırma, `X-Forwarded-For $remote_addr` ile EZME, `X-Forwarded-Host $host`, gövde sınırı).
2. nginx → Next (127.0.0.1:3520; dışa kapalı). `proxy.ts` yalnızca iyimser yönlendirme — **gerçek yetki kontrolü değildir**.
3. Next sayfa/action/route handler → Data Access Layer (`requireAdmin(role?)`, `requireMember()`; üye sorgularında `memberId = oturum`).
4. Uygulama → PostgreSQL (aynı compose ağı, port dışa kapalı).
5. Uygulama → dosya sistemi (`resolveStorageKey` sıkı regex + kök kontrolü; public/private ayrımı).
6. Uygulama → sharp/libvips (güvenilmeyen görsel baytları; bellek/CVE yüzeyi).
7. "use cache" önbelleği (paylaşılan, kullanıcılar arası) — yalnızca public veri girebilir.
8. Geliştirici Mac → sunucu (ssh, DB tüneli, `docker load`).

## STRIDE
| Kategori | Tehdit | Kontroller | Kalan risk / bulgu |
|---|---|---|---|
| **S**poofing | Parola tahmini (panel/üye) | IP 20/15dk + kimlik 10/15dk, 5 hatada 15 dk kilit, bcrypt 12, sahte hash ile zaman eşitleme | Kilit DoS (DÜŞÜK, A-05) |
| S | 2FA atlatma / kod tekrar kullanımı | PendingLogin (5 dk, 5 deneme), TOTP adım tüketimi (`totpLastUsedStep`), kurtarma kodu `updateMany usedAt:null` | — |
| S | Oturum sabitleme / çalınması | Girişte yeni 32 bayt token, eskisi silinir; HttpOnly, `__Host-`, SameSite=Lax; şifre değişince diğer oturumlar kapanır | — |
| S | Davet/sıfırlama token tahmini | 256 bit, SHA-256, tek kullanımlık atomik tüketim, 7 gün / 1 saat | Token URL yolunda → loglar (DÜŞÜK, A-06) |
| S | IP sahteciliği ile hız sınırı atlatma | nginx XFF'yi ezer, uygulama en sağdaki değeri alır, IPv6 /64 kovası | nginx ayarı değişirse kırılır (BİLGİ) |
| **T**ampering | CSRF | Server action: Next Origin/Host kontrolü; `/panel/api/media`: `isSameOrigin` | X-Forwarded-Host güveni (BİLGİ, A-12) |
| T | Yol geçişi / dosya üzerine yazma | Sunucuda üretilen ad, sıkı anahtar regex'i, `startsWith(base)` | — |
| T | Kapasite yarışı | `FOR UPDATE` + `@@unique` | STAFF yoklamada kapasite dışı geri alma (BİLGİ) |
| **R**epudiation | Panel işlemlerinin inkârı | `AuditLog` (kişisel veri yok) | Özel foto görüntüleme loglanmıyor (BİLGİ) |
| **I**nformation disclosure | IDOR (üye) | Her sorguda `memberId = me.id`; başkasının fotoğrafına 404 | Canlı test: temiz |
| I | Önbellek sızıntısı | Üye/panel okumaları önbelleksiz; "use cache" yalnızca public içerik | "use cache" fonksiyonları doğrudan çağrılabilir (BİLGİ, A-11) |
| I | Kullanıcı numaralandırma | Genel hata mesajları | Sıfırlama isteğinde zamanlama farkı (ORTA, A-03); profil e-posta çakışması (DÜŞÜK) |
| I | XSS | React kaçışı, markdown ham HTML kapalı + URL beyaz liste, JSON-LD `<` kaçışı, CSP | Canlı fuzz: temiz |
| I | Hata/log sızıntısı | `logError` yalnızca ad+kod; prod hata mesajları digest | — |
| **D**oS | Decompression bomb, büyük gövde | `limitInputPixels 60M`, akışla yükleme, boyut sınırları | Bellek DoS (ORTA, A-02); nginx 110m her yerde (DÜŞÜK, A-04) |
| D | Disk doldurma | Panel yüklemesi yalnızca yetkili + 60/10dk; tmp temizliği | — |
| **E**levation of privilege | STAFF → OWNER işlemleri | `requireAdmin("OWNER")` (ayarlar, personel, medya/üye silme) | Canlı test: temiz |
| E | Görselden kod çalıştırma | Sihirli bayt; SVG/HTML reddi; nosniff; sharp ile yeniden kodlama | **sharp 0.34.5 bilinen libvips/libheif CVE'leri (YÜKSEK, A-01)** |
