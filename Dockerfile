# Bun for install; Node for `next build` and `server.js`.
# Next 16 breaks under the Bun runtime ("Expected CommonJS module to have a
# function wrapper") both at build and when serving standalone SSR chunks.
FROM oven/bun:1.3.5-alpine AS base

FROM base AS deps

RUN apk add --no-cache libc6-compat

WORKDIR /app

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile

FROM base AS builder

WORKDIR /app

# Placeholders so `lib/env.ts` can parse during `next build`. These stay in the
# builder stage only — production secrets come from `env_file` at runtime.
ENV DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build
ENV BETTER_AUTH_SECRET=build-time-placeholder-secret-min-32-chars
ENV BETTER_AUTH_URL=https://moment.example.com
ENV GOOGLE_CLIENT_ID=build-placeholder
ENV GOOGLE_CLIENT_SECRET=build-placeholder
ENV R2_ACCOUNT_ID=build-placeholder
ENV R2_ACCESS_KEY_ID=build-placeholder
ENV R2_SECRET_ACCESS_KEY=build-placeholder
ENV R2_BUCKET=build-placeholder

COPY --from=deps /app/node_modules ./node_modules

COPY . .

RUN mkdir -p public

ENV NEXT_TELEMETRY_DISABLED=1

RUN apk add --no-cache nodejs

RUN node node_modules/next/dist/bin/next build

FROM base AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3333
ENV HOSTNAME=0.0.0.0

RUN apk add --no-cache nodejs

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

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
