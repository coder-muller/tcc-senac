"use server"

import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  getTableColumns,
  sql,
} from "drizzle-orm"

import { db } from "@/lib/db"
import { categories, transactions } from "@/lib/db/schema"
import { searchContains } from "@/server/search/search-term"

import { requireCategoryAccess } from "./category-access"
import {
  type CategoryListItem,
  getCategoriesSchema,
  type GetCategoriesInput,
  type PaginatedResult,
} from "./category-schema"

export async function getCategories(
  input: GetCategoriesInput
): Promise<PaginatedResult<CategoryListItem> | { error: string }> {
  const result = getCategoriesSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireCategoryAccess(
    "read",
    "Você não tem permissão para ver categorias"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const { search, page, limit } = result.data

  const filters = [eq(categories.organizationId, context.data.organizationId)]

  if (search) {
    filters.push(searchContains(categories.name, search))
  }

  const where = and(...filters)
  const transactionCount = sql<number>`coalesce((
    select count(*)::int
    from ${transactions}
    where ${transactions.categoryId} = ${categories.id}
      and ${transactions.organizationId} = ${categories.organizationId}
  ), 0)`
  const hasTransactions = sql<boolean>`${exists(
    db
      .select({ id: transactions.id })
      .from(transactions)
      .where(
        and(
          eq(transactions.organizationId, context.data.organizationId),
          eq(transactions.categoryId, categories.id)
        )
      )
  )}`

  const [rows, totalRows] = await Promise.all([
    db
      .select({
        ...getTableColumns(categories),
        hasTransactions,
        transactionCount,
      })
      .from(categories)
      .where(where)
      .orderBy(
        desc(categories.isDefault),
        asc(categories.name),
        desc(categories.createdAt),
        desc(categories.id)
      )
      .limit(limit)
      .offset((page - 1) * limit),
    db.select({ total: count() }).from(categories).where(where),
  ])

  return {
    data: rows.map((row) => ({
      ...row,
      transactionCount: Number(row.transactionCount),
    })),
    total: totalRows[0]?.total ?? 0,
  }
}
