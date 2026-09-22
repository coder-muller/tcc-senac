import {
  addDays,
  addMonths,
  addWeeks,
  differenceInCalendarDays,
  differenceInMinutes,
  endOfWeek,
  format,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns"
import { ptBR } from "date-fns/locale"

import { WEEK_STARTS_ON } from "@/lib/calendar/constants"
import { calendarViews, type CalendarView } from "@/lib/calendar/types"

const WEEKDAY_SHORT = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"] as const

export function parseView(value: string | null): CalendarView {
  if (value && calendarViews.includes(value as CalendarView)) {
    return value as CalendarView
  }

  return "week"
}

export function parseISODate(value: string | null): Date | null {
  if (!value) {
    return null
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)

  if (!match) {
    return null
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }

  return date
}

export function toISODate(date: Date): string {
  return format(date, "yyyy-MM-dd")
}

export function addView(date: Date, view: CalendarView, step: number): Date {
  if (view === "day") {
    return addDays(date, step)
  }

  if (view === "week") {
    return addWeeks(date, step)
  }

  return addMonths(date, step)
}

export function getWeekDays(date: Date): Date[] {
  const start = startOfWeek(date, { weekStartsOn: WEEK_STARTS_ON })

  return Array.from({ length: 7 }, (_, index) => addDays(start, index))
}

export function getMonthGrid(date: Date): Date[] {
  const start = startOfWeek(startOfMonth(date), {
    weekStartsOn: WEEK_STARTS_ON,
  })

  return Array.from({ length: 42 }, (_, index) => addDays(start, index))
}

export function getVisibleRange(
  date: Date,
  view: CalendarView
): { from: Date; to: Date } {
  if (view === "month") {
    const days = getMonthGrid(date)
    const from = startOfDay(days[0] ?? date)
    const last = days[days.length - 1] ?? date

    return { from, to: addDays(startOfDay(last), 1) }
  }

  if (view === "day") {
    const from = startOfDay(date)

    return { from, to: addDays(from, 1) }
  }

  const from = startOfWeek(date, { weekStartsOn: WEEK_STARTS_ON })

  return { from, to: addDays(from, 7) }
}

export function weekdayShort(date: Date): string {
  return WEEKDAY_SHORT[(date.getDay() + 6) % 7]
}

/**
 * Sentence case, not title case: in Portuguese the month names and the
 * preposition in "6 de set" stay lowercase, so only the opening letter is
 * ever raised - and week ranges open on a digit, which leaves them untouched.
 * Matches how the dashboard, finances and reports labels are built.
 */
function capitalizeFirst(value: string): string {
  if (!value) {
    return value
  }

  return value.charAt(0).toLocaleUpperCase("pt-BR") + value.slice(1)
}

export function formatToolbarTitle(
  date: Date,
  view: CalendarView,
  options?: { compact?: boolean }
): string {
  return capitalizeFirst(toolbarTitle(date, view, options))
}

function toolbarTitle(
  date: Date,
  view: CalendarView,
  options?: { compact?: boolean }
): string {
  const compact = options?.compact ?? false

  if (view === "day") {
    if (compact) {
      return format(date, "d MMM", { locale: ptBR })
    }

    return format(date, "EEEE, d 'de' MMMM yyyy", { locale: ptBR })
  }

  if (view === "month") {
    if (compact) {
      return format(date, "MMM yyyy", { locale: ptBR })
    }

    return format(date, "MMMM yyyy", { locale: ptBR })
  }

  const start = startOfWeek(date, { weekStartsOn: WEEK_STARTS_ON })
  const end = endOfWeek(date, { weekStartsOn: WEEK_STARTS_ON })

  if (compact) {
    if (start.getMonth() === end.getMonth()) {
      return `${format(start, "d", { locale: ptBR })}–${format(end, "d MMM", { locale: ptBR })}`
    }

    return `${format(start, "d MMM", { locale: ptBR })} – ${format(end, "d MMM", { locale: ptBR })}`
  }

  if (start.getMonth() === end.getMonth()) {
    return `${format(start, "d", { locale: ptBR })} – ${format(end, "d 'de' MMM yyyy", { locale: ptBR })}`
  }

  if (start.getFullYear() === end.getFullYear()) {
    return `${format(start, "d 'de' MMM", { locale: ptBR })} – ${format(end, "d 'de' MMM yyyy", { locale: ptBR })}`
  }

  return `${format(start, "d 'de' MMM yyyy", { locale: ptBR })} – ${format(end, "d 'de' MMM yyyy", { locale: ptBR })}`
}

export function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`
}

export function formatTimeRange(
  start: Date,
  end: Date,
  allDay: boolean
): string {
  if (allDay) {
    const lastDay = addDays(end, -1)
    const days = differenceInCalendarDays(end, start)

    if (days <= 1) {
      return "Dia inteiro"
    }

    return `${format(start, "d MMM", { locale: ptBR })} – ${format(lastDay, "d MMM", { locale: ptBR })}`
  }

  return `${format(start, "HH:mm")} – ${format(end, "HH:mm")}`
}

export function formatNowLabel(now: Date): string {
  return format(now, "HH:mm")
}

export function minutesFromStartOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60
}

export function startOfLocalDay(date: Date): Date {
  return startOfDay(date)
}

export function isEventWaiting(event: { waitingAt?: Date | null }) {
  return event.waitingAt != null
}

export function isEventCanceled(event: { canceledAt?: Date | null }) {
  return event.canceledAt != null
}

export function isEventConfirmed(event: { confirmedAt?: Date | null }) {
  return event.confirmedAt != null
}

export function needsConfirmation(
  event: {
    customerId?: string | null
    canceledAt?: Date | null
    confirmedAt?: Date | null
    end: Date
  },
  now: Date
) {
  return (
    Boolean(event.customerId) &&
    !isEventCanceled(event) &&
    !isEventConfirmed(event) &&
    // Measured from the end, so an event still running today is marked like
    // the day list marks it, and one that is over is left alone.
    event.end > startOfDay(now)
  )
}

export function formatWaitingWait(waitingAt: Date, now: Date): string {
  const minutes = Math.max(0, differenceInMinutes(now, waitingAt))

  if (minutes < 1) {
    return "agora"
  }

  if (minutes < 60) {
    return `há ${minutes} min`
  }

  const hours = Math.floor(minutes / 60)

  if (hours < 24) {
    return `há ${hours} h`
  }

  const days = Math.floor(hours / 24)

  return `há ${days} d`
}
