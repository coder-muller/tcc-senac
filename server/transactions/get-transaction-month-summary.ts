"use server"

import { and, eq, gte, lte, sql } from "drizzle-orm"

import { db } from "@/lib/db"
import { transactions } from "@/lib/db/schema"
import { toBRLAmountString } from "@/lib/formatters"

import { requireTransactionAccess } from "./transaction-access"
import {
  getTransactionMonthSummarySchema,
  type GetTransactionMonthSummaryInput,
  type TransactionMonthSummary,
} from "./transaction-schema"

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

function getDaysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28
  }

  return DAYS_IN_MONTH[month - 1] ?? 31
}

function amountStringToCents(value: string): number {
  const match = value.match(/^(\d{1,10})\.(\d{2})$/)
  if (!match) return 0

  return Number(match[1]) * 100 + Number(match[2])
}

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

function formatSignedBalanceCents(cents: number): string {
  if (cents === 0) {
    return "0.00"
  }

  const negative = cents < 0
  const formatted = toBRLAmountString(Math.abs(cents))
  return negative ? `-${formatted}` : formatted
}

export async function getTransactionMonthSummary(
  input: GetTransactionMonthSummaryInput
): Promise<{ data: TransactionMonthSummary } | { error: string }> {
  const result = getTransactionMonthSummarySchema.safeParse(input)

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

  const [yearStr, monthStr] = result.data.month.split("-")
  const year = Number(yearStr)
  const month = Number(monthStr)
  const daysInMonth = getDaysInMonth(year, month)
  const start = `${yearStr}-${monthStr}-01`
  const end = `${yearStr}-${monthStr}-${String(daysInMonth).padStart(2, "0")}`

  const [summary] = await db
    .select({
      income: sql<string>`coalesce(sum(case when ${transactions.type} = 'INCOME' then ${transactions.amount}::numeric else 0 end), 0)`,
      expense: sql<string>`coalesce(sum(case when ${transactions.type} = 'EXPENSE' then ${transactions.amount}::numeric else 0 end), 0)`,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.organizationId, context.data.organizationId),
        gte(transactions.occurredOn, start),
        lte(transactions.occurredOn, end)
      )
    )

  const income = normalizeSumToCanonical(summary?.income)
  const expense = normalizeSumToCanonical(summary?.expense)
  const balance = formatSignedBalanceCents(
    amountStringToCents(income) - amountStringToCents(expense)
  )

  return {
    data: {
      income,
      expense,
      balance,
    },
  }
}
