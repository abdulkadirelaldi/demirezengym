#!/bin/sh
# Konteyner başlangıcı: yükleme dizinlerini hazırla, bekleyen migration'ları uygula, uygulamayı başlat.
set -eu

UP="${UPLOAD_DIR:-/app/uploads}"
mkdir -p "$UP/public" "$UP/private" "$UP/tmp" 2>/dev/null || {
  echo "[başlangıç] UYARI: $UP yazılabilir değil (bind-mount sahibi uid 1001 olmalı)." >&2
}

if [ "${SKIP_MIGRATIONS:-0}" != "1" ]; then
  echo "[başlangıç] prisma migrate deploy çalıştırılıyor…"
  cd /opt/migrate
  ./node_modules/.bin/prisma migrate deploy
  cd /app
fi

exec "$@"
