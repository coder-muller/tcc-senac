"use server"

import { and, count, desc, eq, gte, lte, sql } from "drizzle-orm"
import type { PgColumn } from "drizzle-orm/pg-core"

import { db } from "@/lib/db"
import { transactions, type Transaction } from "@/lib/db/schema"

import { requireTransactionAccess } from "./transaction-access"
import { getMonthDateRange } from "./month-range"
import {
  getTransactionsSchema,
  type GetTransactionsInput,
  type PaginatedResult,
} from "./transaction-schema"

function ilikeContains(column: PgColumn, value: string) {
  const pattern = `%${value.replace(/[!%_]/g, "!$&")}%`
  return sql`unaccent(${column}) ilike unaccent(${pattern}) escape '!'`
}

export async function getTransactions(
  input: GetTransactionsInput
): Promise<PaginatedResult<Transaction> | { error: string }> {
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

  const { search, type, page, limit, month } = result.data
  const { start, end } = getMonthDateRange(month)

  const filters = [
    eq(transactions.organizationId, context.data.organizationId),
    gte(transactions.occurredOn, start),
    lte(transactions.occurredOn, end),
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
      .select()
      .from(transactions)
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
