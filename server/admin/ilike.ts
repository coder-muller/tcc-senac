import { sql } from "drizzle-orm"
import type { PgColumn } from "drizzle-orm/pg-core"

export function ilikeContains(column: PgColumn, value: string) {
  const pattern = `%${value.replace(/[!%_]/g, "!$&")}%`
  return sql`unaccent(${column}) ilike unaccent(${pattern}) escape '!'`
}
