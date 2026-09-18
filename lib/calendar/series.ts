import { addMinutes, differenceInCalendarDays, format } from "date-fns"
import { ptBR } from "date-fns/locale"

import { parseDateValue, parseTimeValue, toDateValue } from "@/lib/formatters"

/** A package is sold for a period; three months is already a long one. */
export const MAX_SERIES_RANGE_DAYS = 93
export const MAX_SERIES_SESSIONS = 60

/** Sunday is 0, matching `Date.getDay()`; the week is shown starting Monday. */
export const seriesWeekdays = [1, 2, 3, 4, 5, 6, 0] as const

export type SeriesWeekday = (typeof seriesWeekdays)[number]

export const seriesWeekdayLabels: Record<SeriesWeekday, string> = {
  1: "Segunda",
  2: "Terça",
  3: "Quarta",
  4: "Quinta",
  5: "Sexta",
  6: "Sábado",
  0: "Domingo",
}

export const seriesWeekdayShortLabels: Record<SeriesWeekday, string> = {
  1: "Seg",
  2: "Ter",
  3: "Qua",
  4: "Qui",
  5: "Sex",
  6: "Sáb",
  0: "Dom",
}

export function isSeriesWeekday(value: number): value is SeriesWeekday {
  return (seriesWeekdays as readonly number[]).includes(value)
}

export type SeriesDay = {
  weekday: SeriesWeekday
  /** "HH:mm" */
  time: string
}

export type SeriesSession = {
  start: Date
  end: Date
  /** Date-only value of the session's own day. */
  dueDate: string
}

/**
 * Expands a period plus weekday/time pairs into concrete sessions, sorted by
 * start. Runs on the client so the dates carry the viewer's own timezone, the
 * way a single event does.
 */
/** True when the period is longer than a package may be. */
export function isSeriesRangeTooLong(fromDate: string, toDate: string) {
  const start = parseDateValue(fromDate)
  const end = parseDateValue(toDate)

  return (
    start !== null &&
    end !== null &&
    differenceInCalendarDays(end, start) > MAX_SERIES_RANGE_DAYS
  )
}

export function buildSeriesSessions({
  fromDate,
  toDate,
  days,
  duration,
}: {
  fromDate: string
  toDate: string
  days: readonly SeriesDay[]
  duration: number
}): SeriesSession[] {
  const start = parseDateValue(fromDate)
  const end = parseDateValue(toDate)

  if (!start || !end || end < start || days.length === 0) return []

  if (isSeriesRangeTooLong(fromDate, toDate)) return []

  const byWeekday = new Map<number, { hours: number; minutes: number }[]>()

  for (const day of days) {
    const time = parseTimeValue(day.time)

    if (!time) continue

    const times = byWeekday.get(day.weekday) ?? []

    if (
      times.some((t) => t.hours === time.hours && t.minutes === time.minutes)
    ) {
      continue
    }

    times.push(time)
    byWeekday.set(day.weekday, times)
  }

  if (byWeekday.size === 0) return []

  const sessions: SeriesSession[] = []
  const cursor = new Date(start)

  while (cursor <= end) {
    const times = byWeekday.get(cursor.getDay()) ?? []

    for (const time of times) {
      const sessionStart = new Date(cursor)
      sessionStart.setHours(time.hours, time.minutes, 0, 0)

      sessions.push({
        start: sessionStart,
        end: addMinutes(sessionStart, duration),
        dueDate: toDateValue(sessionStart),
      })
    }

    cursor.setDate(cursor.getDate() + 1)
  }

  return sessions.sort((a, b) => a.start.getTime() - b.start.getTime())
}

/** Sorted by start, so a session only needs to clear the one before it. */
export function hasOverlappingSessions(sessions: readonly SeriesSession[]) {
  return sessions.some(
    (session, index) => index > 0 && session.start < sessions[index - 1]!.end
  )
}

/** "Pacote set/2026", named after the month the package starts in. */
export function formatSeriesLabel(start: Date) {
  return `Pacote ${format(start, "MMM/yyyy", { locale: ptBR }).replace(".", "")}`
}

export function formatSessionPosition(number: number, total: number) {
  return `Sessão ${number}/${total}`
}

/**
 * A fresh package form: the rest of `day`'s month from that day, one weekday
 * at 09:00. The payment date is always today, whatever day is on screen.
 */
export function getSeriesFormDefaults(
  day: Date,
  customer: { id: string; name: string } | null = null
) {
  const from = new Date(day)
  const to = new Date(day.getFullYear(), day.getMonth() + 1, 0)
  const weekday = isSeriesWeekday(day.getDay()) ? day.getDay() : 1

  return {
    customer,
    fromDate: toDateValue(from),
    toDate: toDateValue(to < from ? from : to),
    days: [{ weekday: weekday as SeriesWeekday, time: "09:00" }],
    duration: 60,
    amount: "",
    dueMode: "session" as const,
    dueDate: toDateValue(from),
    paid: false,
    occurredOn: toDateValue(new Date()),
    paymentMethod: null,
  }
}
