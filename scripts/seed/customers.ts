/**
 * The customer base, grown one booking at a time.
 *
 * Nobody is created up front: a job either goes to somebody already on the
 * books or brings in a new name. That gives cohorts — people who show up in
 * 2022 and stop coming in 2024 — without scripting them by hand.
 */

import { CUSTOMER_NOTES, VEHICLES, VEHICLE_COLORS } from "./catalog"
import { emailFor, randomDocument, randomFullName, randomPhone } from "./people"
import { chance, pick, randomInt } from "./random"
import type { CalendarDay } from "./schedule"

export type SeedCustomer = {
  id: string
  name: string
  email: string | null
  phone: string | null
  document: string | null
  notes: string | null
  /** The car the shop has on file for them. */
  vehicle: string
  /** Set when the record is written, just before their first booking. */
  createdAt: Date
  visits: number
}

type CustomerState = {
  customer: SeedCustomer
  recurring: boolean
  plannedVisits: number
  /** Months of history after which they stop coming back. */
  lifespanMonths: number
  firstMonth: number
  lastMonth: number
  /** A long-standing customer trades the car in once, and only once. */
  changedVehicle: boolean
}

/** Share of bookings that go to somebody already on the books. */
const RETURN_RATE = 0.7

const RECURRING_SHARE = 0.25

/** How long a regular keeps the same car before it can be traded in. */
const MONTHS_BEFORE_TRADE_IN = 30

function monthIndex(day: CalendarDay): number {
  return day.year * 12 + day.month
}

function describeVehicle(): string {
  return `${pick(VEHICLES)} ${pick(VEHICLE_COLORS)}`
}

export class CustomerBase {
  private readonly states: CustomerState[] = []

  private create(day: CalendarDay, createdAt: Date): CustomerState {
    const name = randomFullName()
    const recurring = chance(RECURRING_SHARE)

    const customer: SeedCustomer = {
      id: crypto.randomUUID(),
      name,
      email: chance(0.75) ? emailFor(name) : null,
      phone: chance(0.94) ? randomPhone() : null,
      document: chance(0.6) ? randomDocument() : null,
      notes: chance(0.4) ? pick(CUSTOMER_NOTES) : null,
      vehicle: describeVehicle(),
      createdAt,
      visits: 0,
    }

    const state: CustomerState = {
      customer,
      recurring,
      plannedVisits: recurring ? randomInt(5, 15) : randomInt(1, 3),
      lifespanMonths: recurring ? randomInt(18, 54) : randomInt(2, 16),
      firstMonth: monthIndex(day),
      lastMonth: monthIndex(day),
      changedVehicle: false,
    }

    this.states.push(state)

    return state
  }

  /** How overdue a customer is for another visit, or null if they are not. */
  private eligibility(state: CustomerState, month: number): number | null {
    if (state.customer.visits >= state.plannedVisits) return null
    if (month > state.firstMonth + state.lifespanMonths) return null

    const gap = month - state.lastMonth
    const minimumGap = state.recurring ? 3 : 2

    return gap >= minimumGap ? gap : null
  }

  /**
   * Hands back the customer for a booking on this day, creating one when
   * nobody on the books is due. `createdAt` is a moment shortly before the
   * booking, so the record predates the job it belongs to.
   */
  bookingFor(
    day: CalendarDay,
    createdAt: Date
  ): { customer: SeedCustomer; returning: boolean } {
    const month = monthIndex(day)
    const candidates: { state: CustomerState; weight: number }[] = []

    for (const state of this.states) {
      const gap = this.eligibility(state, month)

      if (gap !== null) {
        candidates.push({ state, weight: state.recurring ? gap * 3 : gap })
      }
    }

    const state =
      candidates.length > 0 && chance(RETURN_RATE)
        ? pickByWeight(candidates)
        : this.create(day, createdAt)

    if (
      state.recurring &&
      !state.changedVehicle &&
      month - state.firstMonth > MONTHS_BEFORE_TRADE_IN &&
      chance(0.5)
    ) {
      state.customer.vehicle = describeVehicle()
      state.changedVehicle = true
    }

    state.customer.visits += 1
    state.lastMonth = month

    return {
      customer: state.customer,
      returning: state.customer.visits > 1,
    }
  }

  /** Everybody on the books, in the order they first appeared. */
  all(): SeedCustomer[] {
    return this.states.map((state) => state.customer)
  }

  /** Customers who came back often enough to have a history worth writing. */
  regulars(): SeedCustomer[] {
    return this.states
      .filter((state) => state.recurring && state.customer.visits >= 4)
      .map((state) => state.customer)
  }
}

function pickByWeight(
  candidates: readonly { state: CustomerState; weight: number }[]
): CustomerState {
  const total = candidates.reduce(
    (sum, candidate) => sum + Math.max(candidate.weight, 1),
    0
  )
  let threshold = Math.random() * total

  for (const candidate of candidates) {
    threshold -= Math.max(candidate.weight, 1)

    if (threshold <= 0) return candidate.state
  }

  const last = candidates[candidates.length - 1]

  if (!last) {
    throw new Error("pickByWeight called with an empty list")
  }

  return last.state
}
