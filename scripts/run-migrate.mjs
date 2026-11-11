import { drizzle } from "drizzle-orm/postgres-js"
import { migrate } from "drizzle-orm/postgres-js/migrator"
import postgres from "postgres"

const databaseUrl = process.env["DATABASE_URL"]

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to run migrations")
}

// Arbitrary constant shared by every container so blue/green never migrate at
// the same time.
const MIGRATION_LOCK_ID = 727_001

// lock_timeout keeps an ALTER from queuing behind the old container's
// transactions (which would stall all of its traffic); the deploy just fails
// and can be retried. Set per connection, so it also covers the migrator.
const client = postgres(databaseUrl, {
  max: 1,
  connection: { lock_timeout: 10_000 },
})

let exitCode = 0

try {
  await client`select pg_advisory_lock(${MIGRATION_LOCK_ID})`
  try {
    await migrate(drizzle(client), { migrationsFolder: "./drizzle" })
  } finally {
    // Same connection (max: 1), so this releases the lock taken above.
    await client`select pg_advisory_unlock(${MIGRATION_LOCK_ID})`
  }
} catch (error) {
  console.error(error)
  exitCode = 1
} finally {
  await client.end({ timeout: 5 })
}

process.exit(exitCode)
