import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { categories } from "@/lib/db/schema"

export async function requireCategoryInOrganization(
  categoryId: string,
  organizationId: string
): Promise<{ data: { id: string } } | { error: string }> {
  const [category] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        eq(categories.id, categoryId),
        eq(categories.organizationId, organizationId)
      )
    )
    .limit(1)

  if (!category) {
    return { error: "Categoria não encontrada" }
  }

  return { data: category }
}
