/**
 * Monthly costs, sized against what the shop actually collected.
 *
 * Rent, payroll and the utility bills are real fixed costs: they do not move
 * with a good or a bad month, they only get their yearly readjustment. The
 * variable lines are then calibrated so the month lands on a target drawn
 * between 30% and 40% of revenue. When the fixed costs alone already blow
 * past that — a slow January, say — the month simply closes worse, which is
 * what actually happens.
 */

import type { PaymentMethod } from "@/lib/db/schema"

import {
  PAYROLL_LINES,
  RENT_BASE,
  RENT_DESCRIPTION,
  TAX_DESCRIPTION,
  TAX_RATE,
  UTILITY_LINES,
  VARIABLE_EXPENSES,
} from "./catalog"
import { chance, jitter, pick, pickWeighted, randomInt, sample } from "./random"
import { daysInMonth, type CalendarDay } from "./schedule"

export type SeedExpense = {
  id: string
  category: string
  description: string
  occurredOn: string
  amountCents: number
  paymentMethod: PaymentMethod
  createdAt: Date
}

const MIN_EXPENSE_SHARE = 0.3
const MAX_EXPENSE_SHARE = 0.4

/** The shop always buys something, even in a month with no room for it. */
const VARIABLE_FLOOR_CENTS = 60000

/** A single purchase never swallows the whole variable budget. */
const MAX_VARIABLE_LINES = 7
const MIN_VARIABLE_LINES = 3

const EXPENSE_METHODS: readonly (readonly [PaymentMethod, number])[] = [
  ["PIX", 38],
  ["TRANSFER", 24],
  ["DEBIT_CARD", 18],
  ["CREDIT_CARD", 14],
  ["CASH", 6],
]

const VARIABLE_WEIGHTS = VARIABLE_EXPENSES.map(
  (group) => [group, group.weight] as const
)

/** Never a round number: real invoices come with cents. */
function toCents(reais: number): number {
  return Math.max(1000, Math.round(reais * 100) + randomInt(-49, 49))
}

function dateValue(month: CalendarDay, day: number): string {
  const clamped = Math.min(day, daysInMonth(month.year, month.month))

  return `${month.year}-${String(month.month).padStart(2, "0")}-${String(
    clamped
  ).padStart(2, "0")}`
}

function timestampOf(value: string): Date {
  return new Date(`${value}T12:00:00.000Z`)
}

export type ExpenseMonth = {
  month: CalendarDay
  /** Cents collected in the month the costs are being sized against. */
  revenueCents: number
  /** Cents collected the month before, which the tax is charged on. */
  previousRevenueCents: number
  /** Yearly readjustment factor for the fixed costs. */
  factor: number
  /** Costs are only written up to this date, so the current month is partial. */
  cutoff: string
}

export function buildExpenses(months: readonly ExpenseMonth[]): SeedExpense[] {
  const expenses: SeedExpense[] = []

  for (const entry of months) {
    const lines: Omit<SeedExpense, "id">[] = []

    const add = (
      category: string,
      description: string,
      day: number,
      reais: number
    ) => {
      const occurredOn = dateValue(entry.month, day)

      if (occurredOn > entry.cutoff) return

      lines.push({
        category,
        description,
        occurredOn,
        amountCents: toCents(reais),
        paymentMethod: pickWeighted(EXPENSE_METHODS),
        createdAt: timestampOf(occurredOn),
      })
    }

    add("Aluguel", RENT_DESCRIPTION, randomInt(4, 6), RENT_BASE * entry.factor)

    const payrollDay = randomInt(4, 6)

    for (const line of PAYROLL_LINES) {
      add("Salários", line.description, payrollDay, line.base * entry.factor)
    }

    for (const utility of sample(UTILITY_LINES, randomInt(2, 4))) {
      add(
        "Contas",
        utility.description,
        randomInt(8, 25),
        jitter(randomInt(utility.min, utility.max) * entry.factor, 0.06)
      )
    }

    if (entry.previousRevenueCents > 0) {
      add(
        "Impostos",
        TAX_DESCRIPTION,
        20,
        (entry.previousRevenueCents / 100) * TAX_RATE
      )
    }

    const fixedCents = lines.reduce((sum, line) => sum + line.amountCents, 0)
    const target = Math.round(
      entry.revenueCents *
        (MIN_EXPENSE_SHARE +
          Math.random() * (MAX_EXPENSE_SHARE - MIN_EXPENSE_SHARE))
    )
    const budget = Math.max(target - fixedCents, VARIABLE_FLOOR_CENTS)

    for (const line of splitVariableBudget(budget)) {
      const group = line.group

      add(
        group.category,
        pick(group.descriptions),
        randomInt(2, 27),
        line.cents / 100
      )
    }

    for (const line of lines) {
      expenses.push({ id: crypto.randomUUID(), ...line })
    }
  }

  return expenses
}

type VariableLine = {
  group: (typeof VARIABLE_EXPENSES)[number]
  cents: number
}

/**
 * Spreads the month's variable budget over a handful of purchases, weighted at
 * random so no two months split it the same way. A fat month buys more lines
 * rather than one implausibly large invoice.
 */
function splitVariableBudget(budget: number): VariableLine[] {
  const extra = budget > 800000 ? 2 : budget > 400000 ? 1 : 0
  const count = Math.min(
    MAX_VARIABLE_LINES,
    randomInt(MIN_VARIABLE_LINES, MIN_VARIABLE_LINES + 2) + extra
  )

  const weights = Array.from({ length: count }, () => 0.5 + Math.random())
  const total = weights.reduce((sum, weight) => sum + weight, 0)

  return weights.map((weight) => ({
    group: chance(0.55)
      ? (VARIABLE_EXPENSES[0] as (typeof VARIABLE_EXPENSES)[number])
      : pickWeighted(VARIABLE_WEIGHTS),
    cents: Math.round((budget * weight) / total),
  }))
}
