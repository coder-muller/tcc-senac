import {
  addDays,
  addMonths,
  addYears,
  differenceInCalendarDays,
  endOfMonth,
  endOfYear,
  format,
  isSameDay,
  startOfMonth,
  startOfYear,
} from "date-fns"
import { ptBR } from "date-fns/locale"

import { parseDateValue, toDateValue } from "@/lib/formatters"

export type DateOnlyRange = {
  from: string
  to: string
}

export const PERIOD_PRESETS = ["this-month", "last-month", "this-year"] as const

export type PeriodPreset = (typeof PERIOD_PRESETS)[number]

export const PERIOD_PRESET_LABEL: Record<PeriodPreset, string> = {
  "this-month": "Este mês",
  "last-month": "Mês passado",
  "this-year": "Este ano",
}

export function getCurrentMonthRange(now = new Date()): DateOnlyRange {
  return {
    from: toDateValue(startOfMonth(now)),
    to: toDateValue(endOfMonth(now)),
  }
}

export function getPresetRange(
  preset: PeriodPreset,
  now = new Date()
): DateOnlyRange {
  if (preset === "this-month") {
    return getCurrentMonthRange(now)
  }

  if (preset === "last-month") {
    const lastMonth = addMonths(now, -1)
    return {
      from: toDateValue(startOfMonth(lastMonth)),
      to: toDateValue(endOfMonth(lastMonth)),
    }
  }

  return {
    from: toDateValue(startOfYear(now)),
    to: toDateValue(endOfYear(now)),
  }
}

export function parseDateOnlyRange(
  from: string | null,
  to: string | null
): DateOnlyRange | null {
  const start = parseDateValue(from)
  const end = parseDateValue(to)

  if (!start || !end) {
    return null
  }

  if (start > end) {
    return null
  }

  return { from: toDateValue(start), to: toDateValue(end) }
}

export function resolvePeriodRange(
  from: string | null,
  to: string | null,
  now = new Date()
): DateOnlyRange {
  return parseDateOnlyRange(from, to) ?? getCurrentMonthRange(now)
}

export function isCurrentMonthRange(
  range: DateOnlyRange,
  now = new Date()
): boolean {
  const current = getCurrentMonthRange(now)
  return range.from === current.from && range.to === current.to
}

function rangeDates(range: DateOnlyRange) {
  const from = parseDateValue(range.from)
  const to = parseDateValue(range.to)

  if (!from || !to) {
    return null
  }

  return { from, to }
}

export function isCalendarMonthRange(range: DateOnlyRange): boolean {
  const dates = rangeDates(range)

  if (!dates) {
    return false
  }

  return (
    isSameDay(dates.from, startOfMonth(dates.from)) &&
    isSameDay(dates.to, endOfMonth(dates.from))
  )
}

export function isCalendarYearRange(range: DateOnlyRange): boolean {
  const dates = rangeDates(range)

  if (!dates) {
    return false
  }

  return (
    isSameDay(dates.from, startOfYear(dates.from)) &&
    isSameDay(dates.to, endOfYear(dates.from))
  )
}

export function shiftPeriod(
  range: DateOnlyRange,
  direction: 1 | -1
): DateOnlyRange {
  const dates = rangeDates(range)

  if (!dates) {
    return range
  }

  if (isCalendarYearRange(range)) {
    const shifted = addYears(dates.from, direction)
    return {
      from: toDateValue(startOfYear(shifted)),
      to: toDateValue(endOfYear(shifted)),
    }
  }

  if (isCalendarMonthRange(range)) {
    const shifted = addMonths(dates.from, direction)
    return {
      from: toDateValue(startOfMonth(shifted)),
      to: toDateValue(endOfMonth(shifted)),
    }
  }

  const inclusiveDays = differenceInCalendarDays(dates.to, dates.from) + 1

  return {
    from: toDateValue(addDays(dates.from, direction * inclusiveDays)),
    to: toDateValue(addDays(dates.to, direction * inclusiveDays)),
  }
}

export function matchPeriodPreset(
  range: DateOnlyRange,
  now = new Date()
): PeriodPreset | null {
  for (const preset of PERIOD_PRESETS) {
    const presetRange = getPresetRange(preset, now)

    if (presetRange.from === range.from && presetRange.to === range.to) {
      return preset
    }
  }

  return null
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function formatPeriodLabel(range: DateOnlyRange): string {
  const dates = rangeDates(range)

  if (!dates) {
    return ""
  }

  if (isCalendarYearRange(range)) {
    return format(dates.from, "yyyy")
  }

  if (isCalendarMonthRange(range)) {
    return capitalize(format(dates.from, "MMMM yyyy", { locale: ptBR }))
  }

  const sameYear = dates.from.getFullYear() === dates.to.getFullYear()
  const sameMonth = sameYear && dates.from.getMonth() === dates.to.getMonth()

  if (sameMonth) {
    return `${format(dates.from, "d", { locale: ptBR })}-${format(dates.to, "d MMM", { locale: ptBR })}`
  }

  if (sameYear) {
    return `${format(dates.from, "d MMM", { locale: ptBR })} - ${format(dates.to, "d MMM", { locale: ptBR })}`
  }

  return `${format(dates.from, "d MMM yyyy", { locale: ptBR })} - ${format(dates.to, "d MMM yyyy", { locale: ptBR })}`
}
