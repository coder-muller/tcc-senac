# Bun for install; Node 22 (glibc) for `next build` and `server.js`.
# Next 16 breaks under the Bun runtime ("Expected CommonJS module to have a
# function wrapper") both at build and when serving standalone SSR chunks.
#
# Every stage targets the host architecture: the image is built on the Mac
# (Apple Silicon is native arm64) for the arm64 VPS, so nothing runs
# under QEMU. Emulating the build is what forced a single webpack worker and
# made `next build` crawl.

FROM --platform=$BUILDPLATFORM oven/bun:1.3.14-slim AS bun-bin

FROM --platform=$BUILDPLATFORM node:22-bookworm-slim AS deps

COPY --from=bun-bin /usr/local/bin/bun /usr/local/bin/bun

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile

FROM --platform=$BUILDPLATFORM node:22-bookworm-slim AS builder

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

COPY --from=deps /app/node_modules ./node_modules

COPY . .

RUN mkdir -p public

# Placeholders for `lib/env.ts` during `next build`. Written as a file so they
# never persist as image ENV. Production secrets come from `env_file` at runtime.
RUN printf '%s\n' \
  'DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build' \
  'BETTER_AUTH_SECRET=build-time-placeholder-secret-min-32-chars' \
  'BETTER_AUTH_URL=https://moment.example.com' \
  'GITHUB_CLIENT_ID=build-placeholder' \
  'GITHUB_CLIENT_SECRET=build-placeholder' \
  'GOOGLE_CLIENT_ID=build-placeholder' \
  'GOOGLE_CLIENT_SECRET=build-placeholder' \
  'R2_ACCOUNT_ID=build-placeholder' \
  'R2_ACCESS_KEY_ID=build-placeholder' \
  'R2_SECRET_ACCESS_KEY=build-placeholder' \
  'R2_BUCKET=build-placeholder' \
  > .env.production

# The standalone output copies every loaded `.env*` file, and `@next/env`
# fills any variable missing at runtime from it. Removing it keeps a key
# dropped from the VPS `.env` from booting on the public placeholder secret.
RUN node node_modules/next/dist/bin/next build \
  && rm -f .env.production .next/standalone/.env.production

FROM node:22-bookworm-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3333
ENV HOSTNAME=0.0.0.0

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs

RUN mkdir .next && chown nextjs:nodejs .next

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/drizzle ./drizzle
COPY --from=builder --chown=nextjs:nodejs /app/scripts/run-migrate.mjs ./scripts/run-migrate.mjs
COPY --from=builder --chown=nextjs:nodejs /app/scripts/docker-entrypoint.sh ./scripts/docker-entrypoint.sh

# Migrator is not always traced into standalone; copy the two packages it needs.
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/drizzle-orm ./node_modules/drizzle-orm
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/postgres ./node_modules/postgres

RUN chmod +x ./scripts/docker-entrypoint.sh

USER nextjs

EXPOSE 3333

ENTRYPOINT ["./scripts/docker-entrypoint.sh"]
