import { and, eq, ne, sql } from "drizzle-orm"

import { db } from "@/lib/db"
import { categories } from "@/lib/db/schema"

export function namesMatch(column: typeof categories.name, value: string) {
  return sql`lower(public.immutable_unaccent(${column})) = lower(public.immutable_unaccent(${value}))`
}

export async function categoryNameTaken(input: {
  organizationId: string
  name: string
  excludeId?: string
}) {
  const filters = [
    eq(categories.organizationId, input.organizationId),
    namesMatch(categories.name, input.name),
  ]

  if (input.excludeId) {
    filters.push(ne(categories.id, input.excludeId))
  }

  const [existing] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(...filters))
    .limit(1)

  return Boolean(existing)
}
