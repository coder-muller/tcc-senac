/**
 * Settles the money behind every booking.
 *
 * An event carries either a single transaction or an installment plan, never
 * both — the same rule `createEventPayment` and `createEventInstallments`
 * enforce. Installments only turn into revenue once they are paid, so an
 * unpaid one is what the payments tab shows as overdue or upcoming.
 */

import type { PaymentMethod } from "@/lib/db/schema"
import { addMonthsToDateValue, splitCents } from "@/lib/installments"

import type { SeedEvent } from "./events"
import { chance, pickWeighted, randomInt } from "./random"
import { dayToDateValue, type CalendarDay } from "./schedule"

export type SeedInstallment = {
  id: string
  eventId: string
  customerId: string
  number: number
  totalCount: number
  dueDate: string
  amountCents: number
  createdAt: Date
}

export type SeedIncome = {
  id: string
  eventId: string
  installmentId: string | null
  description: string
  occurredOn: string
  amountCents: number
  paymentMethod: PaymentMethod
  createdAt: Date
}

export type SeedPayments = {
  installments: SeedInstallment[]
  incomes: SeedIncome[]
}

const CASH_METHODS: readonly (readonly [PaymentMethod, number])[] = [
  ["PIX", 42],
  ["CREDIT_CARD", 26],
  ["DEBIT_CARD", 16],
  ["CASH", 12],
  ["TRANSFER", 4],
]

const PLAN_METHODS: readonly (readonly [PaymentMethod, number])[] = [
  ["CREDIT_CARD", 52],
  ["PIX", 30],
  ["TRANSFER", 10],
  ["DEBIT_CARD", 5],
  ["CASH", 3],
]

const PLAN_SIZES: readonly (readonly [number, number])[] = [
  [2, 35],
  [3, 30],
  [4, 18],
  [5, 10],
  [6, 7],
]

/** Share of settled jobs that were paid in one go. */
const DIRECT_PAYMENT_RATE = 0.78

/** How future bookings stand: nothing, a promised date, or a paid deposit. */
const FUTURE_UNPAID_RATE = 0.55
const FUTURE_PENDING_RATE = 0.25

/** Only recent plans are allowed to go unpaid; older history is settled. */
const DELINQUENCY_WINDOW_MONTHS = 10
const DELINQUENCY_RATE = 0.15

function shiftDateValue(day: CalendarDay, amount: number): string {
  const shifted = new Date(Date.UTC(day.year, day.month - 1, day.day + amount))

  return dayToDateValue({
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  })
}

/** Midday of a date-only value, which is all `created_at` needs to be. */
function timestampOf(dateValue: string): Date {
  return new Date(`${dateValue}T12:00:00.000Z`)
}

/** Most people pay on the day; a few take a couple of days to transfer. */
function settlementDelay(): number {
  return pickWeighted([
    [0, 70],
    [1, 14],
    [2, 9],
    [3, 7],
  ])
}

/** An installment is rarely paid exactly on its due date. */
function installmentDelay(): number {
  return pickWeighted([
    [0, 46],
    [-1, 8],
    [1, 16],
    [2, 12],
    [3, 10],
    [5, 8],
  ])
}

function monthsBetween(from: CalendarDay, to: CalendarDay): number {
  return (to.year - from.year) * 12 + (to.month - from.month)
}

export function buildPayments(
  events: readonly SeedEvent[],
  today: CalendarDay
): SeedPayments {
  const installments: SeedInstallment[] = []
  const incomes: SeedIncome[] = []
  const todayValue = dayToDateValue(today)

  const addIncome = (income: Omit<SeedIncome, "id">) => {
    incomes.push({ id: crypto.randomUUID(), ...income })
  }

  const addPlan = (
    event: SeedEvent,
    count: number,
    firstDueDate: string,
    settle: (dueDate: string, number: number) => boolean
  ) => {
    const amounts = splitCents(event.priceCents, count)
    const method = pickWeighted(PLAN_METHODS)

    amounts.forEach((amountCents, index) => {
      const number = index + 1
      const dueDate = addMonthsToDateValue(firstDueDate, index)
      const installment: SeedInstallment = {
        id: crypto.randomUUID(),
        eventId: event.id,
        customerId: event.customer.id,
        number,
        totalCount: count,
        dueDate,
        amountCents,
        createdAt: event.createdAt,
      }

      installments.push(installment)

      if (!settle(dueDate, number)) return

      const paidOn = shiftDateValue(
        dayFromValue(dueDate),
        number === 1 ? 0 : installmentDelay()
      )
      const occurredOn = paidOn > todayValue ? todayValue : paidOn

      addIncome({
        eventId: event.id,
        installmentId: installment.id,
        description: `Pagamento ${number}/${count} - ${event.customer.name}`,
        occurredOn,
        amountCents,
        paymentMethod: chance(0.8) ? method : pickWeighted(CASH_METHODS),
        createdAt: timestampOf(occurredOn),
      })
    })
  }

  for (const event of events) {
    if (event.canceledAt) continue

    if (event.past) {
      if (chance(DIRECT_PAYMENT_RATE)) {
        const occurredOn = shiftDateValue(event.day, settlementDelay())

        addIncome({
          eventId: event.id,
          installmentId: null,
          description: `Pagamento - ${event.customer.name}`,
          occurredOn: occurredOn > todayValue ? todayValue : occurredOn,
          amountCents: event.priceCents,
          paymentMethod: pickWeighted(CASH_METHODS),
          createdAt: timestampOf(occurredOn),
        })

        continue
      }

      const recent =
        monthsBetween(event.day, today) <= DELINQUENCY_WINDOW_MONTHS

      addPlan(
        event,
        pickWeighted(PLAN_SIZES),
        dayToDateValue(event.day),
        (dueDate, number) => {
          if (number === 1) return true
          if (dueDate > todayValue) return false

          return !(recent && chance(DELINQUENCY_RATE))
        }
      )

      continue
    }

    if (chance(FUTURE_UNPAID_RATE)) continue

    if (chance(FUTURE_PENDING_RATE / (1 - FUTURE_UNPAID_RATE))) {
      installments.push({
        id: crypto.randomUUID(),
        eventId: event.id,
        customerId: event.customer.id,
        number: 1,
        totalCount: 1,
        dueDate: dayToDateValue(event.day),
        amountCents: event.priceCents,
        createdAt: event.createdAt,
      })

      continue
    }

    // A deposit taken when the job was booked, so it lands on a past date.
    const bookedOn = shiftDateValue(today, -randomInt(0, 20))

    addPlan(
      event,
      randomInt(2, 4),
      bookedOn,
      (_dueDate, number) => number === 1
    )
  }

  return { installments, incomes }
}

function dayFromValue(value: string): CalendarDay {
  const [year, month, day] = value.split("-").map(Number)

  return { year: year ?? 1970, month: month ?? 1, day: day ?? 1 }
}

/** Income actually collected in a given month, keyed as `YYYY-MM`. */
export function revenueByMonth(
  incomes: readonly SeedIncome[]
): Map<string, number> {
  const totals = new Map<string, number>()

  for (const income of incomes) {
    const key = income.occurredOn.slice(0, 7)

    totals.set(key, (totals.get(key) ?? 0) + income.amountCents)
  }

  return totals
}

/** Every event that ended up with money attached, for the summary line. */
export function paidEventCount(incomes: readonly SeedIncome[]): number {
  return new Set(incomes.map((income) => income.eventId)).size
}
