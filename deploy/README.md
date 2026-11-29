# Demirezen Gym — yayına alma

Hedef: ortak VPS (`ssh askar`; Yaren Yılmaz + mailcow ile paylaşımlı, 1 CPU, ~1 GB boş RAM).
nginx + certbot (webroot) önde; uygulama `127.0.0.1:3520`; kendi Postgres'i; dizin `/opt/demirezengym`.
İmaj sunucuda **derlenmez**: `deploy/sunucu/gonder.sh` Mac'te (colima) linux/amd64 derler, ssh ile `docker load` eder.

> **Sunucuya dokunan her adım proje sahibinin onayıyla yapılır.**

## 0. Gereksinimler

- DNS: `demirezengym.com` ve `www.demirezengym.com` → sunucu IP'si (`A`; IPv6 için bkz. kontrol listesi).
- Mac: Docker + colima (`colima start --cpu 4 --memory 6`), `docker buildx` colima builder'ı, pnpm, ssh erişimi (`askar`).

## 1. Sunucuda ilk kurulum

```bash
ssh askar
mkdir -p /opt/demirezengym/{uploads,yedek} && cd /opt/demirezengym
chown -R 1001:1001 uploads      # konteyner kullanıcısı (nextjs, uid 1001) yazabilmeli
chmod 700 yedek
# .env (chmod 600) — değerleri SUNUCUDA üretin:
cat > .env <<'EOT'
POSTGRES_DB=demirezen
POSTGRES_USER=demirezen
POSTGRES_PASSWORD=<openssl rand -hex 24>
APP_URL=https://demirezengym.com
IP_HASH_SALT=<openssl rand -hex 32>
TOTP_ENC_KEY=<openssl rand -hex 32>
SMTP_HOST=mail.kiyimedya.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=bildirim@demirezengym.com
SMTP_PASS=<mailcow kutu şifresi>
EMAIL_FROM="Demirezen Gym <bildirim@demirezengym.com>"
EOT
chmod 600 .env
```

`deploy/sunucu/docker-compose.yml` dosyasını `/opt/demirezengym/docker-compose.yml` olarak kopyalayın
(gonder.sh her yayında günceller) ve DB'yi başlatın: `docker compose up -d db`.

> `TOTP_ENC_KEY` kaybolursa/değişirse panel 2FA kurulumları çözülemez; `.env` ile birlikte güvenli yerde yedekleyin.

## 2. nginx + sertifika

```bash
# Hız sınırı bölgeleri (http bağlamı; site dosyası bunları kullanır — önce bu dosya olmalı):
cat > /etc/nginx/conf.d/demirezengym-limit.conf <<'EOT'
limit_req_zone $binary_remote_addr zone=demirezengym_giris:10m rate=10r/m;
limit_req_zone $binary_remote_addr zone=demirezengym_form:10m rate=30r/m;
EOT
cp nginx-demirezengym.com.conf /etc/nginx/sites-available/demirezengym.com
# İlk seferde yalnızca 80 bloğu (443 blokları sertifika olmadan yüklenmez): 443 bloklarını geçici yorum satırı yapın
ln -s /etc/nginx/sites-available/demirezengym.com /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot certonly --webroot -w /var/www/letsencrypt -d demirezengym.com -d www.demirezengym.com \
  --deploy-hook "systemctl reload nginx"
# 443 bloklarını açın
nginx -t && systemctl reload nginx
```

Dosyada hazır: genel `client_max_body_size 10m`, yalnızca `/panel/api/media` için 110m + `proxy_request_buffering off`;
`/uye/davet/…` ve `/uye/sifre-sifirla/…` için `access_log off` (token'lar loga düşmez); giriş uçlarında `limit_req`;
`merge_slashes on`; `X-Forwarded-For`/`X-Forwarded-Host` `$remote_addr`/`$host` ile **ezilir** (değiştirmeyin).
`limit_req_zone` tanımları http bağlamında olmak zorunda olduğundan yukarıdaki `conf.d` dosyası şarttır;
yoksa `nginx -t` "zero size shared memory zone" hatası verir.

## 3. İlk yayın (Mac'ten)

```bash
deploy/sunucu/gonder.sh
```

Betik: DB'ye ssh tüneli açar → bekleyen migration'ları uygular → derler → imajı gönderir → pg_dump yedeği → `docker compose up -d uygulama` → sağlık kontrolü.

İlk yayından sonra başlangıç verisi (yönetici + içerik). Seed, uygulama imajında TypeScript çalışmadığı için Mac'ten tünel üzerinden çalıştırılır:

```bash
# gonder.sh'deki gibi tünel açıkken (veya: ssh -L 15433:<db-konteyner-ip>:5432 askar)
DATABASE_URL="postgresql://demirezen:<şifre>@127.0.0.1:15433/demirezen?schema=public" \
ADMIN_SEED_EMAIL="..." ADMIN_SEED_PASSWORD="..." NODE_ENV=production pnpm db:seed
```

Seed idempotenttir; üretimde (`NODE_ENV=production`) demo üye **oluşturulmaz**.
`https://demirezengym.com/panel/giris` → ilk girişte yönetici (OWNER) için **2FA kurulumu zorunludur**;
kurtarma kodlarını parola yöneticisine kaydedin, ardından **Hesabım**'dan şifreyi değiştirin.

## Önizleme (alan adı alınmadan önce)

`deploy/sunucu/nginx-onizleme.conf` → `/etc/nginx/sites-available/demirezen-onizleme`; `.env`'de
`APP_URL=https://demirezen.abdulkadirelaldi.com`; yayın: `SITE_URL=https://demirezen.abdulkadirelaldi.com deploy/sunucu/gonder.sh`.
Basic Auth dosyası `/etc/nginx/demirezen-onizleme.htpasswd`. Gerçek alan adına geçişte: önizleme sitesini kaldır,
üretim conf'unu kur + certbot, `.env` APP_URL'yi değiştir, `gonder.sh` (SITE_URL'siz) çalıştır.

`pnpm import:brand` üretimde: tünelli `DATABASE_URL` + yerel geçici `UPLOAD_DIR` ile çalıştırılır, ardından
`rsync -a <UPLOAD_DIR>/ askar:/opt/demirezengym/uploads/ && chown -R 1001:1001` yapılır.
İçerik tohumlandıktan sonra imaj YENİDEN derlenmeli (build anındaki veri statik kabuğa girer).

## 4. Güncelleme

Commit'leyin → `deploy/sunucu/gonder.sh`. Migration'lar hem derlemeden önce (tünel) hem konteyner başlangıcında (`prisma migrate deploy`, idempotent) uygulanır. Kapatmak için `SKIP_MIGRATIONS=1`.

Geri dönüş: `docker images demirezengym-uygulama` → önceki etiketi `latest` yapın → `docker compose up -d uygulama`. Yedek: `yedek/oncesi-<sürüm>.dump`.

## 5. Yedekleme (cron)

```bash
# /opt/demirezengym/yedekle.sh (chmod 700)
#!/bin/sh
set -eu
cd /opt/demirezengym
STAMP=$(date +%Y%m%d-%H%M)
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > yedek/gunluk-$STAMP.dump
tar -czf yedek/uploads-$STAMP.tgz uploads/private uploads/public
find yedek -name 'gunluk-*' -mtime +30 -delete
find yedek -name 'uploads-*' -mtime +7 -delete
```

`crontab -e`: `30 3 * * * /opt/demirezengym/yedekle.sh >> /var/log/demirezengym-yedek.log 2>&1`

Yedekler kişisel veri (KVKK) ve **özel ilerleme fotoğrafları** içerir: dizin `700`, sunucu dışına şifreli kopya önerilir. Silinen kayıtlar 30 gün yedeklerde kalır — KVKK metninde belirtilmeli.

## 6. Saklama süreleri (KVKK, günlük)

Uygulama imajı `retention.mjs` (scripts/retention.ts'in tek dosyalık paketi) içerir. Compose'taki `saklama` servisi
(`profiles: [araclar]`) sürekli ÇALIŞMAZ; host cron'u günde bir kez kısa ömürlü konteyner olarak başlatır:

`crontab -e`: `15 4 * * * cd /opt/demirezengym && docker compose run --rm saklama >> /var/log/demirezengym-saklama.log 2>&1`

Neden bu yöntem: paylaşımlı VPS'te (~1 GB boş) 24 saat boşta bekleyen döngülü bir servis sürekli bellek tutar;
`docker compose exec uygulama …` ise uygulamanın 384 MB sınırını paylaşır. `run --rm` birkaç saniye çalışır,
kendi `mem_limit: 128m` sınırı vardır ve sonra kaybolur. Elle: `docker compose run --rm saklama`.

| Veri | Silinme |
| --- | --- |
| Üyeye dönüşmeyen adaylar (+ bekleyen referans ödülleri) | Oluşturulmadan **12 ay** sonra |
| Davet / şifre sıfırlama token'ları | Süresi dolunca veya kullanıldıktan 1 gün sonra |
| Süresi dolmuş panel/üye oturumları, 2FA bekleyen girişler | Süre dolunca |
| Hız sınırı sayaçları | Pencere bittikten 1 gün sonra |
| İz kayıtları (AuditLog) | 1 yıl |
| Yarım kalmış yükleme ara dosyaları | 6 saat |
| DB'de kaydı olmayan (yetim) `uploads/public` ve `uploads/private` dosyaları | 24 saatten eskiyse |

Ayrıca üye durumları üyelik tarihleriyle eşitlenir (dondurma bitti → aktif, üyelik bitti → süresi doldu).
Üye panelden silinince özel fotoğrafları diskten anında silinir. Silinen sayılar AuditLog'a `retention.run` olarak yazılır (kişisel veri yok).

## 7. Yerel / tek sunucu (docker-compose.yml, kök dizin)

```bash
cp .env.example .env   # POSTGRES_PASSWORD, IP_HASH_SALT, TOTP_ENC_KEY, BUILD_DATABASE_URL doldurun
docker compose up -d db
docker compose run --rm migrate                 # migration
docker compose run --rm migrate pnpm db:seed    # başlangıç verisi
docker compose build app && docker compose up -d app retention
```

Uygulama `http://127.0.0.1:3520`. `BUILD_DATABASE_URL=postgresql://demirezen:<şifre>@127.0.0.1:5434/demirezen?schema=public`.

## 8. Kontrol listesi

- [ ] `.env` izinleri `600`; `POSTGRES_PASSWORD`, `IP_HASH_SALT`, `TOTP_ENC_KEY` rastgele üretildi ve güvenli yedeklendi
- [ ] `uploads/` sahibi uid 1001; yedekleme cron'u çalışıyor, bir geri yükleme denendi
- [ ] Panel: OWNER 2FA kuruldu, kurtarma kodları saklandı, şifre değiştirildi
- [ ] Panel → Site ayarları: telefon, WhatsApp, e-posta (bildirimler), saatler, harita gömme adresi girildi
- [ ] Panel → Eğitmenler/Paketler: yer tutucu kayıtlar ("Eğitmen 1", fiyatsız paketler) gerçek bilgilerle güncellendi
- [ ] SMTP: mailcow'da `bildirim@demirezengym.com` kutusu, SPF/DKIM/DMARC; Ayarlar → "Test e-postası gönder" başarılı
- [ ] Saklama cron'u (`docker compose run --rm saklama`): `/var/log/demirezengym-saklama.log` içinde günlük "tamamlandı" satırı
- [ ] `/etc/nginx/conf.d/demirezengym-limit.conf` mevcut, `nginx -t` temiz
- [ ] Gerçek istemci IP'si: nginx `X-Forwarded-For $remote_addr` (ezer); AAAA kaydı varsa Docker userland-proxy IPv6 notu (Yaren README)
- [ ] `/media/` ve `/uye/foto/` yanıt başlıkları: `nosniff`, sırasıyla `immutable` ve `private, no-store`
