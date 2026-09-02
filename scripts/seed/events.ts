/**
 * Builds the whole booking history: how busy each month was, which car came
 * in, who worked on it and what it cost.
 */

import type { EventTone } from "@/lib/calendar"
import { IMPORT_TIME_ZONE, zonedDateTimeToUtc } from "@/lib/import/timezone"

import type { Service } from "./catalog"
import { SERVICE_WEIGHTS, SERVICES } from "./catalog"
import { CustomerBase, type SeedCustomer } from "./customers"
import { PriceIndex, quote } from "./pricing"
import { chance, jitter, pick, pickWeighted, randomInt, sample } from "./random"
import {
  Agenda,
  businessDaysOf,
  dayToDateValue,
  isBusinessDay,
  roundedDuration,
  type CalendarDay,
} from "./schedule"

export type SeedEvent = {
  id: string
  customer: SeedCustomer
  day: CalendarDay
  start: Date
  end: Date
  tone: EventTone
  description: string
  /** Quoted price in cents. */
  priceCents: number
  past: boolean
  canceledAt: Date | null
  createdAt: Date
  /** True when the customer had already been to the shop before. */
  returning: boolean
}

export type Timeline = {
  startDay: CalendarDay
  today: CalendarDay
  customers: CustomerBase
  events: SeedEvent[]
  /** The yearly readjustment, reused to age the fixed costs the same way. */
  index: PriceIndex
}

/** Bookings per month at the start and at the end of the seeded history. */
const MIN_MONTHLY_VOLUME = 11
const MAX_MONTHLY_VOLUME = 17

/** The floor and ceiling the monthly count is clamped to. */
const VOLUME_FLOOR = 10
const VOLUME_CEILING = 18

/** January is dead, December is packed. */
const SEASONALITY: readonly number[] = [
  0.88, 0.9, 1.0, 1.0, 1.0, 0.96, 0.92, 1.0, 1.04, 1.05, 1.12, 1.2,
]

const FUTURE_HORIZON_DAYS = 60

const PAST_CANCELLATION_RATE = 0.035
const FUTURE_CANCELLATION_RATE = 0.02

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: IMPORT_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

export function calendarDayOf(instant: Date): CalendarDay {
  const [year, month, day] = dayFormatter.format(instant).split("-").map(Number)

  return { year: year ?? 1970, month: month ?? 1, day: day ?? 1 }
}

function shift(day: CalendarDay, amount: number): CalendarDay {
  const shifted = new Date(Date.UTC(day.year, day.month - 1, day.day + amount))

  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  }
}

function compareDays(left: CalendarDay, right: CalendarDay): number {
  return (
    left.year - right.year || left.month - right.month || left.day - right.day
  )
}

function minutesToTimeValue(minutes: number): string {
  const hours = String(Math.floor(minutes / 60)).padStart(2, "0")
  const rest = String(minutes % 60).padStart(2, "0")

  return `${hours}:${rest}`
}

function instantAt(day: CalendarDay, minutes: number): Date {
  const instant = zonedDateTimeToUtc(
    dayToDateValue(day),
    minutesToTimeValue(minutes)
  )

  if (!instant) {
    throw new Error(`Horário inválido em ${dayToDateValue(day)}`)
  }

  return instant
}

/**
 * The history does not start exactly five years ago: it starts on a working
 * day of a month drawn from the five-to-five-and-a-half-year window.
 */
export function pickStartDay(today: CalendarDay): CalendarDay {
  const monthsBack = randomInt(60, 65)
  const anchor = new Date(Date.UTC(today.year, today.month - 1 - monthsBack, 1))
  const year = anchor.getUTCFullYear()
  const month = anchor.getUTCMonth() + 1

  const candidates = businessDaysOf(year, month).filter(
    (day) => day.day > 1 && day.day < 25
  )

  return pick(candidates.length > 0 ? candidates : businessDaysOf(year, month))
}

function monthlyVolume(offset: number, span: number, month: number): number {
  const progress = span <= 1 ? 1 : offset / (span - 1)
  const trend =
    MIN_MONTHLY_VOLUME + (MAX_MONTHLY_VOLUME - MIN_MONTHLY_VOLUME) * progress
  const season = SEASONALITY[month - 1] ?? 1
  const count = Math.round(jitter(trend * season, 0.12))

  return Math.min(VOLUME_CEILING, Math.max(VOLUME_FLOOR, count))
}

/** Bookings thin out the further ahead you look. */
function futureBookings(daysAhead: number): number {
  if (daysAhead <= 14) {
    if (chance(0.45)) return 2
    return chance(0.6) ? 1 : 0
  }

  if (daysAhead <= 30) return chance(0.5) ? 1 : 0

  return chance(0.25) ? 1 : 0
}

/** Long jobs are the ones people book weeks in advance. */
function pickService(daysAhead: number): Service {
  if (daysAhead > 30 && chance(0.55)) {
    const longJobs = SERVICES.filter((service) => service.crew === "team")

    return pick(longJobs)
  }

  return pickWeighted(SERVICE_WEIGHTS)
}

function describe(service: Service, vehicle: string, upsell: string | null) {
  return upsell
    ? `${service.name} com ${upsell} — ${vehicle}`
    : `${service.name} — ${vehicle}`
}

export function buildTimeline(now: Date): Timeline {
  const today = calendarDayOf(now)
  const startDay = pickStartDay(today)
  const span =
    (today.year - startDay.year) * 12 + (today.month - startDay.month) + 1

  const index = new PriceIndex(startDay, Math.ceil(span / 12) + 1)
  const customers = new CustomerBase()
  const agenda = new Agenda()
  const events: SeedEvent[] = []

  /**
   * Books one job. The service is drawn once and then looked for across the
   * candidate days: re-drawing it on every miss would quietly throw away the
   * long team jobs, which are the ones a full day has no room for.
   */
  const book = (
    days: readonly CalendarDay[],
    daysAhead: number,
    past: boolean
  ) => {
    const service = pickService(daysAhead)
    const duration = roundedDuration(service.minDuration, service.maxDuration)

    for (const day of sample(days, 12)) {
      const slot = agenda.book(day, duration, service.crew)

      if (!slot) continue

      const start = instantAt(day, slot.start)
      const bookedDaysEarlier = past
        ? randomInt(1, 21)
        : Math.max(1, Math.min(daysAhead, randomInt(3, 40)))
      const createdAt = new Date(
        start.getTime() - bookedDaysEarlier * 24 * 60 * 60 * 1000
      )
      const booking = customers.bookingFor(day, createdAt)
      const priced = quote({
        service,
        day,
        index,
        isReturning: booking.returning,
      })
      const canceled = chance(
        past ? PAST_CANCELLATION_RATE : FUTURE_CANCELLATION_RATE
      )

      events.push({
        id: crypto.randomUUID(),
        customer: booking.customer,
        day,
        start,
        end: instantAt(day, slot.end),
        tone: slot.tone,
        description: describe(service, booking.customer.vehicle, priced.upsell),
        priceCents: priced.cents,
        past,
        canceledAt: canceled
          ? new Date(start.getTime() - randomInt(1, 4) * 24 * 60 * 60 * 1000)
          : null,
        createdAt,
        returning: booking.returning,
      })

      return
    }
  }

  for (let offset = 0; offset < span; offset += 1) {
    const anchor = new Date(
      Date.UTC(startDay.year, startDay.month - 1 + offset, 1)
    )
    const year = anchor.getUTCFullYear()
    const month = anchor.getUTCMonth() + 1
    const allDays = businessDaysOf(year, month)
    const days = allDays.filter(
      (day) => compareDays(day, startDay) >= 0 && compareDays(day, today) <= 0
    )

    if (days.length === 0) continue

    const full = monthlyVolume(offset, span, month)
    const share = days.length / Math.max(allDays.length, 1)
    const count = Math.max(1, Math.round(full * share))

    for (let booking = 0; booking < count; booking += 1) {
      book(days, 0, true)
    }
  }

  for (let ahead = 1; ahead <= FUTURE_HORIZON_DAYS; ahead += 1) {
    const day = shift(today, ahead)

    if (!isBusinessDay(day)) continue

    const count = futureBookings(ahead)

    for (let booking = 0; booking < count; booking += 1) {
      book([day], ahead, false)
    }
  }

  events.sort((left, right) => left.start.getTime() - right.start.getTime())

  return { startDay, today, customers, events, index }
}
