"use server"

import { and, eq, gte, lte, sql } from "drizzle-orm"

import { db } from "@/lib/db"
import { transactions } from "@/lib/db/schema"
import { toBRLAmountString } from "@/lib/formatters"
import {
  fillRevenueExpenseSeries,
  isReportGroupEnabled,
  type ReportSeriesGroup,
  type RevenueExpensePoint,
} from "@/lib/reports/series"
import { requireTransactionAccess } from "@/server/transactions/transaction-access"

import {
  getRevenueExpenseSeriesSchema,
  type GetRevenueExpenseSeriesInput,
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

function bucketDateExpr(group: ReportSeriesGroup) {
  if (group === "month") {
    return sql<string>`to_char(date_trunc('month', ${transactions.occurredOn}::timestamp), 'YYYY-MM-DD')`
  }

  if (group === "quarter") {
    return sql<string>`to_char(date_trunc('quarter', ${transactions.occurredOn}::timestamp), 'YYYY-MM-DD')`
  }

  if (group === "year") {
    return sql<string>`to_char(date_trunc('year', ${transactions.occurredOn}::timestamp), 'YYYY-MM-DD')`
  }

  return sql<string>`to_char(date_trunc('day', ${transactions.occurredOn}::timestamp), 'YYYY-MM-DD')`
}

export async function getRevenueExpenseSeries(
  input: GetRevenueExpenseSeriesInput
): Promise<{ data: RevenueExpensePoint[] } | { error: string }> {
  const result = getRevenueExpenseSeriesSchema.safeParse(input)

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

  const { from, to, group } = result.data
  const range = { from, to }

  if (!isReportGroupEnabled(range, group)) {
    return { error: "Intervalo longo demais para este agrupamento" }
  }

  const bucket = bucketDateExpr(group)

  const rows = await db
    .select({
      date: bucket,
      income: sql<string>`coalesce(sum(case when ${transactions.type} = 'INCOME' then ${transactions.amount}::numeric else 0 end), 0)`,
      expense: sql<string>`coalesce(sum(case when ${transactions.type} = 'EXPENSE' then ${transactions.amount}::numeric else 0 end), 0)`,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.organizationId, context.data.organizationId),
        gte(transactions.occurredOn, from),
        lte(transactions.occurredOn, to)
      )
    )
    .groupBy(bucket)
    .orderBy(bucket)

  const points = rows.map((row) => ({
    date: row.date,
    income: normalizeSumToCanonical(row.income),
    expense: normalizeSumToCanonical(row.expense),
  }))

  return {
    data: fillRevenueExpenseSeries(range, group, points),
  }
}
