"use server"

import { and, eq, gte, lte, sql } from "drizzle-orm"

import { db } from "@/lib/db"
import { categories, transactions } from "@/lib/db/schema"
import { toBRLAmountString } from "@/lib/formatters"
import type { CategoryBreakdownRow } from "@/lib/reports/categories"
import { requireTransactionAccess } from "@/server/transactions/transaction-access"

import {
  getCategoryBreakdownSchema,
  type GetCategoryBreakdownInput,
} from "./report-series-schema"

function normalizeSumToCanonical(value: unknown): string {
  if (value === null || value === undefined) {
    return "0.00"
  }

  const normalized = String(value).trim()
  if (!normalized || normalized === "0") {
    return "0.00"
  }

  const match = normalized.match(/^(\d+)(?:\.(\d{1,2}))?/)
  if (!match) {
    return "0.00"
  }

  const cents =
    Number(match[1]) * 100 +
    Number((match[2] ?? "00").padEnd(2, "0").slice(0, 2))

  if (!Number.isFinite(cents) || cents === 0) {
    return "0.00"
  }

  return toBRLAmountString(cents)
}

export async function getCategoryBreakdown(
  input: GetCategoryBreakdownInput
): Promise<{ data: CategoryBreakdownRow[] } | { error: string }> {
  const result = getCategoryBreakdownSchema.safeParse(input)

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

  const { from, to, type } = result.data
  const amountSum = sql<string>`coalesce(sum(${transactions.amount}::numeric), 0)`

  const rows = await db
    .select({
      categoryId: transactions.categoryId,
      name: categories.name,
      amount: amountSum,
    })
    .from(transactions)
    .leftJoin(categories, eq(categories.id, transactions.categoryId))
    .where(
      and(
        eq(transactions.organizationId, context.data.organizationId),
        eq(transactions.type, type),
        gte(transactions.occurredOn, from),
        lte(transactions.occurredOn, to)
      )
    )
    .groupBy(transactions.categoryId, categories.name)
    .having(sql`sum(${transactions.amount}::numeric) > 0`)

  return {
    data: rows.map((row) => ({
      categoryId: row.categoryId,
      name: row.name,
      amount: normalizeSumToCanonical(row.amount),
    })),
  }
}
