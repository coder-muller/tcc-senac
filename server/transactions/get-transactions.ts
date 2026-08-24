"use server"

import {
  and,
  count,
  desc,
  eq,
  getTableColumns,
  gte,
  lte,
  sql,
} from "drizzle-orm"
import type { PgColumn } from "drizzle-orm/pg-core"

import { db } from "@/lib/db"
import { categories, transactions } from "@/lib/db/schema"

import { requireTransactionAccess } from "./transaction-access"
import {
  getTransactionsSchema,
  type GetTransactionsInput,
  type PaginatedResult,
  type TransactionListItem,
} from "./transaction-schema"

function ilikeContains(column: PgColumn, value: string) {
  const pattern = `%${value.replace(/[!%_]/g, "!$&")}%`
  return sql`unaccent(${column}) ilike unaccent(${pattern}) escape '!'`
}

export async function getTransactions(
  input: GetTransactionsInput
): Promise<PaginatedResult<TransactionListItem> | { error: string }> {
  const result = getTransactionsSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireTransactionAccess(
    "read",
    "Você não tem permissão para ver transações"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const { search, type, page, limit, from, to } = result.data

  const filters = [
    eq(transactions.organizationId, context.data.organizationId),
    gte(transactions.occurredOn, from),
    lte(transactions.occurredOn, to),
  ]

  if (search) {
    filters.push(ilikeContains(transactions.description, search))
  }

  if (type) {
    filters.push(eq(transactions.type, type))
  }

  const where = and(...filters)

  const [rows, totalRows] = await Promise.all([
    db
      .select({
        ...getTableColumns(transactions),
        categoryName: categories.name,
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(where)
      .orderBy(
        desc(transactions.occurredOn),
        desc(transactions.createdAt),
        desc(transactions.id)
      )
      .limit(limit)
      .offset((page - 1) * limit),
    db.select({ total: count() }).from(transactions).where(where),
  ])

  return {
    data: rows,
    total: totalRows[0]?.total ?? 0,
  }
}
