import { z } from "zod"

/** Prisma-style `?schema=` is not a libpq option and breaks postgres.js. */
function normalizeDatabaseUrl(url: string) {
  const parsed = new URL(url)
  parsed.searchParams.delete("schema")
  return parsed.toString()
}

const envSchema = z.object({
  DATABASE_URL: z.url().transform(normalizeDatabaseUrl),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
  GITHUB_CLIENT_ID: z.string().min(1),
  GITHUB_CLIENT_SECRET: z.string().min(1),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  R2_ACCOUNT_ID: z.string().min(1),
  R2_ACCESS_KEY_ID: z.string().min(1),
  R2_SECRET_ACCESS_KEY: z.string().min(1),
  R2_BUCKET: z.string().min(1),
  SUPPORT_WHATSAPP: z
    .string()
    .regex(
      /^\d{10,15}$/,
      "SUPPORT_WHATSAPP deve conter apenas dígitos (ex.: 5511999999999)"
    )
    .optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(1).default("Moment <moment@example.com>"),
})

export type Env = z.infer<typeof envSchema>

/**
 * Dynamic `process.env["…"]` lookups so Next.js does not inline production
 * secrets into the standalone bundle at `next build`. Values come from the
 * container `env_file` at runtime.
 */
function readProcessEnv() {
  return {
    DATABASE_URL: process.env["DATABASE_URL"],
    BETTER_AUTH_SECRET: process.env["BETTER_AUTH_SECRET"],
    BETTER_AUTH_URL: process.env["BETTER_AUTH_URL"],
    GITHUB_CLIENT_ID: process.env["GITHUB_CLIENT_ID"],
    GITHUB_CLIENT_SECRET: process.env["GITHUB_CLIENT_SECRET"],
    GOOGLE_CLIENT_ID: process.env["GOOGLE_CLIENT_ID"],
    GOOGLE_CLIENT_SECRET: process.env["GOOGLE_CLIENT_SECRET"],
    R2_ACCOUNT_ID: process.env["R2_ACCOUNT_ID"],
    R2_ACCESS_KEY_ID: process.env["R2_ACCESS_KEY_ID"],
    R2_SECRET_ACCESS_KEY: process.env["R2_SECRET_ACCESS_KEY"],
    R2_BUCKET: process.env["R2_BUCKET"],
    SUPPORT_WHATSAPP: process.env["SUPPORT_WHATSAPP"],
    RESEND_API_KEY: process.env["RESEND_API_KEY"] || undefined,
    EMAIL_FROM: process.env["EMAIL_FROM"] || undefined,
  }
}

let cached: Env | undefined

function loadEnv(): Env {
  cached ??= envSchema.parse(readProcessEnv())
  return cached
}

export const env: Env = new Proxy({} as Env, {
  get(_target, prop: string) {
    return loadEnv()[prop as keyof Env]
  },
})
