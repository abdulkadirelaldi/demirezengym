# syntax=docker/dockerfile:1.7
# Demirezen Gym — çok aşamalı üretim imajı (Next.js standalone, root olmayan kullanıcı). Yaren Yılmaz kalıbı.
#
# ÖNEMLİ: cacheComponents açık olduğundan `next build`, "use cache" ile önbelleklenen içerik
# sorgularını derleme sırasında çalıştırır → derleme anında VERİTABANINA ERİŞİM GEREKİR.
# Bağlantı adresi imaja gömülmesin diye BuildKit "secret" olarak verilir (deploy/README.md).
#
# Yüklemeler: /app/uploads (public/ + private/) — kalıcı olması için bind-mount edilir
# (sunucu: /opt/demirezengym/uploads → /app/uploads). Konteyner kullanıcısı uid 1001.

ARG NODE_VERSION=22
ARG PRISMA_VERSION=7.10.1
ARG DOTENV_VERSION=18.0.10

# ───────────── base ─────────────
FROM node:${NODE_VERSION}-bookworm-slim AS base
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    NEXT_TELEMETRY_DISABLED=1 \
    COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
WORKDIR /app

# ───────────── deps: bağımlılıklar + prisma generate ─────────────
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY prisma ./prisma
COPY prisma.config.ts ./
# prisma.config.ts DATABASE_URL ister; generate için gerçek bağlantı gerekmez.
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    DATABASE_URL="postgresql://build:build@localhost:5432/build" \
    pnpm install --frozen-lockfile

# ───────────── migrator: ilk kurulum/seed için tek seferlik araç imajı ─────────────
# docker compose run --rm migrate              → prisma migrate deploy
# docker compose run --rm migrate pnpm db:seed → başlangıç verisi
FROM deps AS migrator
COPY . .
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" pnpm prisma generate
CMD ["pnpm", "prisma", "migrate", "deploy"]

# ───────────── builder ─────────────
FROM deps AS builder
COPY . .
ARG APP_URL=https://demirezengym.com
ENV APP_URL=${APP_URL} \
    NODE_ENV=production
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" pnpm prisma generate
# KVKK saklama betiği: tek dosyalık paket (standalone imaj TypeScript çalıştıramaz)
RUN pnpm build:retention
RUN --mount=type=secret,id=database_url,required=true \
    DATABASE_URL="$(cat /run/secrets/database_url)" pnpm build

# ───────────── runner ─────────────
FROM node:${NODE_VERSION}-bookworm-slim AS runner
ARG PRISMA_VERSION
ARG DOTENV_VERSION
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates tini \
 && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    UPLOAD_DIR=/app/uploads

RUN groupadd --system --gid 1001 nodejs \
 && useradd --system --uid 1001 --gid nodejs --no-create-home nextjs

# Başlangıçta `prisma migrate deploy` için küçük, ayrı bir araç kurulumu (standalone çıktısı Prisma CLI'yi içermez).
WORKDIR /opt/migrate
RUN npm init -y >/dev/null \
 && npm install --no-audit --no-fund --omit=dev "prisma@${PRISMA_VERSION}" "dotenv@${DOTENV_VERSION}" \
 && npm cache clean --force
COPY prisma/schema.prisma ./prisma/schema.prisma
COPY prisma/migrations ./prisma/migrations
COPY prisma.config.ts ./prisma.config.ts

WORKDIR /app
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/dist/retention.mjs ./retention.mjs
COPY --chmod=0755 deploy/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
# Yükleme dizini (bind-mount edilmezse konteyner içinde kalır — üretimde MUTLAKA mount edin)
RUN mkdir -p /app/uploads/public /app/uploads/private /app/uploads/tmp && chown -R nextjs:nodejs /app/uploads

USER nextjs
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["tini", "--", "docker-entrypoint.sh"]
CMD ["node", "server.js"]
