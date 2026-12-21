#!/usr/bin/env bash
# Yerel önizleme: son `pnpm build` çıktısını proje dışına kopyalar ve dev veritabanıyla 3530'da çalıştırır.
# Kullanım: pnpm build && bash scripts/yerel-onizleme.sh  →  http://localhost:3530
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${TMPDIR:-/tmp}/demirezengym-onizleme"
set -a
# shellcheck disable=SC1091
. "$ROOT/.env"
set +a
case "$UPLOAD_DIR" in /*) ;; *) UPLOAD_DIR="$ROOT/${UPLOAD_DIR#./}" ;; esac
export UPLOAD_DIR NODE_ENV=production HOSTNAME=localhost PORT="${PORT:-3530}"
export APP_URL="http://localhost:$PORT"
rm -rf "$OUT"
mkdir -p "$OUT/.next"
cp -R "$ROOT/.next/standalone/." "$OUT/"
cp -R "$ROOT/.next/static" "$OUT/.next/static"
mkdir -p "$OUT/public"
cp -R "$ROOT/public/." "$OUT/public/"
cd "$OUT"
exec node server.js
