/**
 * Ages the catalog prices across the seeded history. Every year gets its own
 * readjustment, so a coating quoted in the first year is visibly cheaper than
 * the same coating quoted last month.
 */

import type { Service } from "./catalog"
import { UPSELLS } from "./catalog"
import { chance, jitter, pick, randomFloat } from "./random"
import type { CalendarDay } from "./schedule"

const MIN_YEARLY_READJUSTMENT = 1.06
const MAX_YEARLY_READJUSTMENT = 1.09

/** Quotes land on round tens, the way a shop writes them down. */
const PRICE_STEP_CENTS = 1000

export class PriceIndex {
  private readonly factors: number[]

  constructor(
    private readonly start: CalendarDay,
    years: number
  ) {
    this.factors = [1]

    for (let year = 1; year <= years; year += 1) {
      const previous = this.factors[year - 1] ?? 1

      this.factors.push(
        previous * randomFloat(MIN_YEARLY_READJUSTMENT, MAX_YEARLY_READJUSTMENT)
      )
    }
  }

  private yearsSince(day: CalendarDay): number {
    const months =
      (day.year - this.start.year) * 12 + (day.month - this.start.month)

    return Math.max(0, Math.floor(months / 12))
  }

  factorAt(day: CalendarDay): number {
    const index = this.yearsSince(day)

    return this.factors[Math.min(index, this.factors.length - 1)] ?? 1
  }
}

function toStepCents(reais: number): number {
  return Math.max(
    PRICE_STEP_CENTS,
    Math.round((reais * 100) / PRICE_STEP_CENTS) * PRICE_STEP_CENTS
  )
}

export type QuotedService = {
  /** Price in cents, ready for `toBRLAmountString`. */
  cents: number
  /** The add-on that was sold with it, when there was one. */
  upsell: string | null
}

/**
 * Quotes a job: catalog range, aged by the yearly index, nudged per car, and
 * then discounted for a regular or grown by an add-on.
 */
export function quote({
  service,
  day,
  index,
  isReturning,
}: {
  service: Service
  day: CalendarDay
  index: PriceIndex
  isReturning: boolean
}): QuotedService {
  const factor = index.factorAt(day)
  const base = randomFloat(service.minPrice, service.maxPrice) * factor
  let reais = jitter(base, 0.05)

  if (isReturning && chance(0.28)) {
    reais *= randomFloat(0.88, 0.95)
  }

  let upsell: string | null = null

  if (service.crew === "team" && chance(0.3)) {
    const addOn = pick(UPSELLS)
    upsell = addOn.name
    reais += jitter(addOn.price * factor, 0.08)
  }

  return { cents: toStepCents(reais), upsell }
}
