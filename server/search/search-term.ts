import { sql } from "drizzle-orm"
import type { PgColumn } from "drizzle-orm/pg-core"

/**
 * Matches anywhere inside the value, accent- and case-insensitive.
 *
 * The expression has to be written exactly as the trigram indexes declare it
 * (`lower(public.immutable_unaccent(col))`), or the planner falls back to a
 * sequential scan on every table the finder touches.
 */
export function searchContains(column: PgColumn, term: string) {
  const pattern = `%${term.replace(/[!%_]/g, "!$&")}%`

  return sql`lower(public.immutable_unaccent(${column})) like lower(public.immutable_unaccent(${pattern})) escape '!'`
}

/** Trigram only becomes selective at three characters, but two still answers
 *  usefully on small tables — below that every row matches and nothing is
 *  worth showing. */
export const MIN_SEARCH_LENGTH = 2
