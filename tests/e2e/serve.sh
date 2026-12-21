#!/usr/bin/env bash
# E2E sunucusu (Yaren kalıbı): TEST veritabanına karşı production build → standalone kopyası proje
# dışına alınır → 3100'de çalışır. cacheComponents nedeniyle `next build` derleme anında DB okur, bu yüzden
# build de test DB'ye karşı alınır. E2E_SKIP_BUILD=1 ile mevcut .next/standalone yeniden kullanılır.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PORT="${E2E_PORT:-3100}"
OUT="${TMPDIR:-/tmp}/demirezengym-e2e-server"

cd "$ROOT"
set -a
# shellcheck disable=SC1091
. "$ROOT/.env"
set +a
# Veritabanı adını demirezen_test yap (dev DB'ye ASLA dokunma).
DATABASE_URL="${TEST_DATABASE_URL:-$(node -e 'const u=new URL(process.env.DATABASE_URL);u.pathname="/demirezen_test";console.log(u.toString())')}"
case "$DATABASE_URL" in *_test\?*|*_test) ;; *) echo "Test DB değil: $DATABASE_URL" >&2; exit 1 ;; esac
export DATABASE_URL
export APP_URL="http://localhost:${PORT}"
# Testler gerçek e-posta GÖNDERMEZ: sağlayıcılar kapatılır (sendEmail/deliverEmail başarısız döner, akış devam eder).
export RESEND_API_KEY="" SMTP_HOST="" SMTP_USER="" SMTP_PASS=""
export UPLOAD_DIR="${E2E_UPLOAD_DIR:-${TMPDIR:-/tmp}/demirezengym-e2e-uploads}"
mkdir -p "$UPLOAD_DIR"

if [ "${E2E_SKIP_BUILD:-0}" != "1" ]; then
  # Build anında DB okunduğu için önce test DB hazırlanır (migrate deploy + seed, idempotent).
  DATABASE_URL="$DATABASE_URL" pnpm exec tsx tests/setup/prepare-db.ts >/dev/null
  NODE_ENV=production pnpm build
fi
rm -rf "$OUT"
mkdir -p "$OUT"
cp -R .next/standalone/. "$OUT/"
mkdir -p "$OUT/.next"
cp -R .next/static "$OUT/.next/static"
mkdir -p "$OUT/public" && cp -R public/. "$OUT/public/"

export NODE_ENV=production PORT HOSTNAME=localhost
cd "$OUT"
exec node server.js
