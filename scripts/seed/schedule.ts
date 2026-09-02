/**
 * Opening hours, the holiday calendar and the per-detailer agenda.
 *
 * Everything here works on calendar days and minutes past midnight in the
 * shop's own timezone; only `lib/import/timezone` turns a slot into the UTC
 * instant that `events.start` stores.
 */

import type { EventTone } from "@/lib/calendar"

import type { ServiceCrew } from "./catalog"
import { pick, randomInt, shuffle } from "./random"

export type CalendarDay = { year: number; month: number; day: number }

export type TimeWindow = { start: number; end: number }

/** One detailer. The tone is how the calendar tells them apart. */
export type Detailer = { name: string; tone: EventTone }

export const DETAILERS: readonly Detailer[] = [
  { name: "Guilherme", tone: "session" },
  { name: "Diego", tone: "sage" },
  { name: "Rafael", tone: "rose" },
]

/** Jobs that take the whole shop get their own colour. */
export const TEAM_TONE: EventTone = "internal"

const MORNING: TimeWindow = { start: 8 * 60, end: 11 * 60 + 30 }
const AFTERNOON: TimeWindow = { start: 13 * 60 + 30, end: 18 * 60 }

/** Indexed by `getUTCDay()`: Sunday is closed, Saturday is mornings only. */
const OPENING_HOURS: readonly (readonly TimeWindow[])[] = [
  [],
  [MORNING, AFTERNOON],
  [MORNING, AFTERNOON],
  [MORNING, AFTERNOON],
  [MORNING, AFTERNOON],
  [MORNING, AFTERNOON],
  [MORNING],
]

const SLOT_STEP = 30

export function dayToDateValue(day: CalendarDay): string {
  const month = String(day.month).padStart(2, "0")
  const date = String(day.day).padStart(2, "0")

  return `${day.year}-${month}-${date}`
}

export function dayOfWeek(day: CalendarDay): number {
  return new Date(Date.UTC(day.year, day.month - 1, day.day)).getUTCDay()
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

/** Meeus/Jones/Butcher: Easter Sunday drives the movable holidays. */
function easterSunday(year: number): CalendarDay {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const dayOfMonth = ((h + l - 7 * m + 114) % 31) + 1

  return { year, month, day: dayOfMonth }
}

function shiftDays(day: CalendarDay, amount: number): CalendarDay {
  const shifted = new Date(Date.UTC(day.year, day.month - 1, day.day + amount))

  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  }
}

const FIXED_HOLIDAYS: readonly [number, number][] = [
  [1, 1],
  [4, 21],
  [5, 1],
  [9, 7],
  [10, 12],
  [11, 2],
  [11, 15],
  [12, 25],
]

const holidayCache = new Map<number, Set<string>>()

function holidaysOf(year: number): Set<string> {
  const cached = holidayCache.get(year)

  if (cached) return cached

  const easter = easterSunday(year)
  const holidays = new Set<string>(
    FIXED_HOLIDAYS.map(([month, day]) => dayToDateValue({ year, month, day }))
  )

  // Carnival Monday and Tuesday, Good Friday and Corpus Christi.
  for (const offset of [-48, -47, -2, 60]) {
    holidays.add(dayToDateValue(shiftDays(easter, offset)))
  }

  holidayCache.set(year, holidays)

  return holidays
}

export function isHoliday(day: CalendarDay): boolean {
  return holidaysOf(day.year).has(dayToDateValue(day))
}

export function openingHoursOf(day: CalendarDay): readonly TimeWindow[] {
  if (isHoliday(day)) return []

  return OPENING_HOURS[dayOfWeek(day)] ?? []
}

export function isBusinessDay(day: CalendarDay): boolean {
  return openingHoursOf(day).length > 0
}

/** Every day the shop is open in a month, in calendar order. */
export function businessDaysOf(year: number, month: number): CalendarDay[] {
  const days: CalendarDay[] = []

  for (let day = 1; day <= daysInMonth(year, month); day += 1) {
    const candidate = { year, month, day }

    if (isBusinessDay(candidate)) days.push(candidate)
  }

  return days
}

export type Slot = {
  /** Minutes past midnight, in the shop's timezone. */
  start: number
  end: number
  tone: EventTone
  crew: Detailer[]
}

type Booking = { start: number; end: number }

/**
 * Tracks what each detailer is already doing, day by day. Two detailers can be
 * busy at the same time on different cars, which is where the overlapping
 * blocks on the calendar come from; nobody is ever booked twice.
 */
export class Agenda {
  private readonly bookings = new Map<string, Booking[]>()

  private key(day: CalendarDay, detailer: Detailer): string {
    return `${dayToDateValue(day)}#${detailer.name}`
  }

  private bookingsFor(day: CalendarDay, detailer: Detailer): Booking[] {
    const key = this.key(day, detailer)
    const existing = this.bookings.get(key)

    if (existing) return existing

    const created: Booking[] = []
    this.bookings.set(key, created)

    return created
  }

  private isFree(
    day: CalendarDay,
    detailer: Detailer,
    start: number,
    end: number
  ): boolean {
    return this.bookingsFor(day, detailer).every(
      (booking) => booking.end <= start || booking.start >= end
    )
  }

  /**
   * Start times a job of this length could legally take on this day. Both ends
   * have to land inside an opening window: a short job therefore stays within
   * one of them, while a long one may run through the break — the car stays,
   * the shop does not reopen at noon to start it.
   */
  private candidateStarts(day: CalendarDay, duration: number): number[] {
    const windows = openingHoursOf(day)

    if (windows.length === 0) return []

    const closes = (minute: number) =>
      windows.some((window) => minute > window.start && minute <= window.end)

    const contained: number[] = []
    const crossing: number[] = []

    for (const window of windows) {
      for (let start = window.start; start < window.end; start += SLOT_STEP) {
        const end = start + duration

        if (end <= window.end) {
          contained.push(start)
        } else if (closes(end)) {
          crossing.push(start)
        }
      }
    }

    // Keeping the car through the break is for jobs that cannot fit a window,
    // not the default for anything longer than a couple of hours.
    return contained.length > 0 ? contained : crossing
  }

  /**
   * Books a job, returning the slot it landed on, or null when the day has no
   * room left for it.
   */
  book(day: CalendarDay, duration: number, crew: ServiceCrew): Slot | null {
    const starts = shuffle(this.candidateStarts(day, duration))

    if (starts.length === 0) return null

    for (const start of starts) {
      const end = start + duration

      if (crew === "team") {
        const free = DETAILERS.every((detailer) =>
          this.isFree(day, detailer, start, end)
        )

        if (!free) continue

        for (const detailer of DETAILERS) {
          this.bookingsFor(day, detailer).push({ start, end })
        }

        return { start, end, tone: TEAM_TONE, crew: [...DETAILERS] }
      }

      const available = DETAILERS.filter((detailer) =>
        this.isFree(day, detailer, start, end)
      )

      if (available.length === 0) continue

      const detailer = pick(available)
      this.bookingsFor(day, detailer).push({ start, end })

      return { start, end, tone: detailer.tone, crew: [detailer] }
    }

    return null
  }
}

/** Durations land on the half hour, the way a shop actually quotes them. */
export function roundedDuration(min: number, max: number): number {
  const steps = Math.floor((max - min) / SLOT_STEP)

  return min + randomInt(0, Math.max(steps, 0)) * SLOT_STEP
}
