import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"

import { env } from "@/lib/env"

import * as schema from "./schema"

const globalForDb = globalThis as typeof globalThis & {
  postgres?: ReturnType<typeof postgres>
}

// Explicit pool: 10 fits the 512 MB container and the blue/green overlap
// (2 containers = 20 connections). Idle and old connections are recycled so a
// dropped link never lingers; no global statement_timeout because imports can
// legitimately run long.
const client =
  globalForDb.postgres ??
  postgres(env.DATABASE_URL, {
    max: 10,
    idle_timeout: 20,
    max_lifetime: 60 * 30,
    connect_timeout: 10,
  })

if (process.env.NODE_ENV !== "production") {
  globalForDb.postgres = client
}

export const db = drizzle({ client, schema })
