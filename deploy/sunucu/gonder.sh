#!/usr/bin/env bash
# Yeni sürümü yayına al — GELİŞTİRME MAKİNESİNDE (Mac + colima) çalışır. (Yaren Yılmaz gonder.sh uyarlaması)
#
#   deploy/sunucu/gonder.sh
#
# Adımlar:
#  1. Yalnızca commit'lenmiş kod çıkar.
#  2. Sunucudaki DB konteynerine ssh tüneli açılır (port dışa açık değil). cacheComponents nedeniyle
#     `next build` derleme anında DB'yi okur; bağlantı BuildKit secret'ı ile verilir, imaja gömülmez.
#  3. linux/amd64 imaj colima'da derlenir (QEMU ara sıra segfault verir → 3 deneme).
#     colima en az 4 CPU / 6 GB olmalı: `colima start --cpu 4 --memory 6`.
#  4. İmaj ssh üzerinden `docker load` edilir (bağlantı kopabilir → 3 deneme).
#  5. Sunucuda göç öncesi pg_dump yedeği alınır, uygulama yeni imajla kalkar
#     (migration'ları konteyner başlangıcında entrypoint uygular).
#  6. https://demirezengym.com sağlık kontrolü; eski imajlar temizlenir (güncel + bir önceki kalır).
#
# SUNUCUYA DOKUNAN HER ÇALIŞTIRMA PROJE SAHİBİNİN ONAYIYLA YAPILIR.
set -euo pipefail

SUNUCU=${SUNUCU:-askar}                 # ~/.ssh/config
SITE_URL=${SITE_URL:-https://demirezengym.com}
DIZIN=/opt/demirezengym
TUNEL_PORT=15433
LIMA_HOST=192.168.5.2                   # colima/lima içinden Mac'in 127.0.0.1'i
SSH_SECENEK=(-o ServerAliveInterval=15 -o ServerAliveCountMax=8 -o ConnectTimeout=20)
cd "$(dirname "$0")/../.."

if [ -n "$(git status --porcelain -- src prisma public scripts package.json pnpm-lock.yaml Dockerfile next.config.ts)" ]; then
  echo "Kaydedilmemiş değişiklik var — yayına yalnızca commit'lenmiş kod çıkar." >&2
  exit 1
fi
SURUM=$(git rev-parse --short=9 HEAD)
IMAJ=demirezengym-uygulama
echo "[gonder] sürüm $SURUM"

# ── 1. DB tüneli ─────────────────────────────────────────────
DB_IP=$(ssh "${SSH_SECENEK[@]}" "$SUNUCU" "cd $DIZIN && docker compose up -d --wait db >/dev/null 2>&1 && \
  docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' demirezengym-db-1")
ssh "${SSH_SECENEK[@]}" -f -N -o ExitOnForwardFailure=yes -L "$TUNEL_PORT:$DB_IP:5432" "$SUNUCU"
trap 'pkill -f "L $TUNEL_PORT:$DB_IP:5432" || true' EXIT
PGUSER=$(ssh "${SSH_SECENEK[@]}" "$SUNUCU" "grep '^POSTGRES_USER=' $DIZIN/.env | cut -d= -f2")
PGPASS=$(ssh "${SSH_SECENEK[@]}" "$SUNUCU" "grep '^POSTGRES_PASSWORD=' $DIZIN/.env | cut -d= -f2")
PGDB=$(ssh "${SSH_SECENEK[@]}" "$SUNUCU" "grep '^POSTGRES_DB=' $DIZIN/.env | cut -d= -f2")
export BUILD_DB="postgresql://${PGUSER}:${PGPASS}@${LIMA_HOST}:${TUNEL_PORT}/${PGDB}?schema=public"

# Derlemeden ÖNCE şema güncel olmalı (build içerik sorgularını çalıştırır): bekleyen migration'lar tünelden uygulanır.
DATABASE_URL="postgresql://${PGUSER}:${PGPASS}@127.0.0.1:${TUNEL_PORT}/${PGDB}?schema=public" pnpm prisma migrate deploy

# ── 2. Derleme ───────────────────────────────────────────────
for deneme in 1 2 3; do
  if docker buildx build --builder colima --platform linux/amd64 --target runner \
      --secret id=database_url,env=BUILD_DB --build-arg APP_URL="$SITE_URL" \
      -t "$IMAJ:$SURUM" -t "$IMAJ:latest" --load . ; then
    break
  fi
  [ "$deneme" = 3 ] && { echo "[gonder] derleme 3 denemede başarısız." >&2; exit 1; }
  echo "[gonder] derleme $deneme başarısız, tekrar deneniyor…" >&2
done

# ── 3. Gönderim ──────────────────────────────────────────────
for deneme in 1 2 3; do
  if docker save --platform linux/amd64 "$IMAJ:$SURUM" "$IMAJ:latest" | gzip -1 \
      | ssh "${SSH_SECENEK[@]}" "$SUNUCU" 'gunzip | docker load'; then
    break
  fi
  [ "$deneme" = 3 ] && { echo "[gonder] gönderim 3 denemede başarısız; canlı değişmedi." >&2; exit 1; }
  echo "[gonder] gönderim koptu, tekrar deneniyor…" >&2; sleep 10
done

# ── 4. Yedek + yayın ────────────────────────────────────────
scp -q "${SSH_SECENEK[@]}" deploy/sunucu/docker-compose.yml "$SUNUCU:$DIZIN/docker-compose.yml.yeni"
ssh "${SSH_SECENEK[@]}" "$SUNUCU" "set -e; umask 077; cd $DIZIN; mkdir -p yedek
  docker compose -f docker-compose.yml.yeni config -q
  docker compose exec -T db sh -c 'pg_dump -U \"\$POSTGRES_USER\" -d \"\$POSTGRES_DB\" -Fc' > yedek/oncesi-$SURUM.dump
  find yedek -name 'oncesi-*' -mtime +7 -delete
  [ -f docker-compose.yml ] && cp docker-compose.yml docker-compose.yml.onceki
  mv docker-compose.yml.yeni docker-compose.yml
  docker compose up -d --wait uygulama
  docker images $IMAJ --format '{{.Tag}}' | grep -vx latest | grep -vx $SURUM | tail -n +2 | xargs -r -I{} docker rmi $IMAJ:{} >/dev/null || true
  docker image prune -f >/dev/null"

# ── 5. Sağlık ───────────────────────────────────────────────
for _ in $(seq 24); do
  if [ "$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$SITE_URL/")" = 200 ]; then
    echo "[gonder] $SURUM yayında: $SITE_URL"
    exit 0
  fi
  sleep 5
done
echo "[gonder] $SURUM YAYINA ÇIKMADI: 2 dakikada sağlıklı yanıt yok. Geri dönüş: sunucuda önceki imaj etiketini 'latest' olarak yeniden etiketleyip 'docker compose up -d uygulama'." >&2
exit 1
