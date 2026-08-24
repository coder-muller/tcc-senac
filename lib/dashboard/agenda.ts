import { addDays, isSameDay, startOfDay } from "date-fns"

import { isEventWaiting, type CalendarEvent } from "@/lib/calendar"

export type DayAgendaSections = {
  allDay: CalendarEvent[]
  waiting: CalendarEvent[]
  happening: CalendarEvent[]
  upcoming: CalendarEvent[]
  past: CalendarEvent[]
  timed: CalendarEvent[]
  nowAware: boolean
}

export type WeekDaySummary = {
  date: Date
  count: number
  peekTitle: string | null
  events: CalendarEvent[]
}

function byStartThenId(a: CalendarEvent, b: CalendarEvent) {
  const startDiff = a.start.getTime() - b.start.getTime()

  if (startDiff !== 0) {
    return startDiff
  }

  return a.id.localeCompare(b.id)
}

export function eventsOverlappingDay(
  events: CalendarEvent[],
  day: Date
): CalendarEvent[] {
  const from = startOfDay(day)
  const to = addDays(from, 1)

  return events
    .filter((event) => event.start < to && event.end > from)
    .sort(byStartThenId)
}

export function groupDayAgenda(
  events: CalendarEvent[],
  day: Date,
  now: Date,
  options: { waitingEnabled: boolean }
): DayAgendaSections {
  const dayEvents = eventsOverlappingDay(events, day)
  const allDay = dayEvents.filter((event) => event.allDay)
  const timed = dayEvents.filter((event) => !event.allDay)
  const nowAware = isSameDay(day, now)

  if (!nowAware) {
    return {
      allDay,
      waiting: [],
      happening: [],
      upcoming: [],
      past: [],
      timed,
      nowAware,
    }
  }

  const waiting =
    options.waitingEnabled && timed.length > 0
      ? timed.filter((event) => isEventWaiting(event))
      : []
  const waitingIds = new Set(waiting.map((event) => event.id))
  const rest = timed.filter((event) => !waitingIds.has(event.id))

  return {
    allDay,
    waiting,
    happening: rest.filter(
      (event) => event.start.getTime() <= now.getTime() && event.end > now
    ),
    upcoming: rest.filter((event) => event.start > now),
    past: rest.filter((event) => event.end <= now),
    timed: [],
    nowAware,
  }
}

export function summarizeWeekDays(
  events: CalendarEvent[],
  days: Date[],
  now: Date
): WeekDaySummary[] {
  return days.map((date) => {
    const dayEvents = eventsOverlappingDay(events, date)
    const peek =
      dayEvents.find((event) => event.end > now) ?? dayEvents[0] ?? null

    return {
      date,
      count: dayEvents.length,
      peekTitle: peek?.title ?? null,
      events: dayEvents,
    }
  })
}

export function dayAgendaIsEmpty(sections: DayAgendaSections) {
  if (sections.nowAware) {
    return (
      sections.allDay.length === 0 &&
      sections.waiting.length === 0 &&
      sections.happening.length === 0 &&
      sections.upcoming.length === 0 &&
      sections.past.length === 0
    )
  }

  return sections.allDay.length === 0 && sections.timed.length === 0
}
