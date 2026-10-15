import { addDays, addHours, setHours, startOfDay, startOfHour } from "date-fns"

import { isEventCanceled, type CalendarEvent } from "@/lib/calendar"

import type { DayAgendaSections } from "./agenda"

export type DayBarRange = {
  start: Date
  end: Date
}

export type DayBarBlock = {
  event: CalendarEvent
  /** Percentages of the bar, so it stretches with its container. */
  left: number
  width: number
  lane: number
  lanes: number
}

export type DayFocus =
  | { kind: "live"; event: CalendarEvent }
  | { kind: "waiting"; event: CalendarEvent }
  | { kind: "next"; event: CalendarEvent }
  | { kind: "done"; count: number }
  | { kind: "empty" }

function clampToDay(date: Date, day: Date) {
  const from = startOfDay(day)
  const to = addDays(from, 1)

  if (date < from) return from
  if (date > to) return to
  return date
}

/** The working day the bar always shows, in hours. */
const DAY_BAR_OPENS_AT = 8
const DAY_BAR_CLOSES_AT = 18

/**
 * The bar keeps a fixed 08:00–18:00 scale, so every day reads the same. An
 * event outside it stretches that end out to the whole hour that covers it.
 */
export function dayBarRange(timed: CalendarEvent[], day: Date): DayBarRange {
  const from = startOfDay(day)
  // Wall-clock hours, not elapsed ones: on a daylight-saving day 8 hours
  // after midnight is not 08:00.
  let start = setHours(from, DAY_BAR_OPENS_AT)
  let end = setHours(from, DAY_BAR_CLOSES_AT)

  for (const event of timed) {
    const eventStart = startOfHour(clampToDay(event.start, day))
    const eventEnd = clampToDay(event.end, day)
    const eventEndHour = startOfHour(eventEnd)
    const coveredEnd =
      eventEndHour < eventEnd ? addHours(eventEndHour, 1) : eventEndHour

    if (eventStart < start) start = eventStart
    if (coveredEnd > end) end = coveredEnd
  }

  return { start, end }
}

/** Where a moment falls on the bar, as a percentage; may leave 0–100. */
export function dayBarOffset(date: Date, range: DayBarRange) {
  const span = range.end.getTime() - range.start.getTime()

  return ((date.getTime() - range.start.getTime()) / span) * 100
}

/**
 * Overlapping events share the bar's thickness. Lanes are counted per cluster
 * of overlaps, so one double-booked hour never thins out the rest of the day.
 */
export function layoutDayBar(
  timed: CalendarEvent[],
  day: Date,
  range: DayBarRange
): DayBarBlock[] {
  const blocks: DayBarBlock[] = []
  let cluster: DayBarBlock[] = []
  let laneEnds: number[] = []
  let clusterEnd = -Infinity

  function closeCluster() {
    for (const block of cluster) {
      block.lanes = laneEnds.length
    }

    cluster = []
    laneEnds = []
  }

  for (const event of timed) {
    const start = clampToDay(event.start, day).getTime()
    const end = Math.max(clampToDay(event.end, day).getTime(), start + 1)

    if (start >= clusterEnd) {
      closeCluster()
    }

    let lane = laneEnds.findIndex((laneEnd) => laneEnd <= start)

    if (lane === -1) {
      lane = laneEnds.length
      laneEnds.push(end)
    } else {
      laneEnds[lane] = end
    }

    clusterEnd = Math.max(clusterEnd, end)

    const startOffset = dayBarOffset(new Date(start), range)
    const block: DayBarBlock = {
      event,
      left: startOffset,
      width: dayBarOffset(new Date(end), range) - startOffset,
      lane,
      lanes: 1,
    }

    cluster.push(block)
    blocks.push(block)
  }

  closeCluster()

  return blocks
}

/**
 * The one thing worth saying about today, in order of urgency: who is in the
 * room, who is waiting, who comes next - or that the day is over.
 */
export function pickDayFocus(sections: DayAgendaSections): DayFocus {
  const active = (events: CalendarEvent[]) =>
    events.filter((event) => !isEventCanceled(event))

  const live = active(sections.happening)[0]
  if (live) return { kind: "live", event: live }

  const waiting = active(sections.waiting)[0]
  if (waiting) return { kind: "waiting", event: waiting }

  const next = active(sections.upcoming)[0]
  if (next) return { kind: "next", event: next }

  const done = active(sections.past).length
  if (done > 0) return { kind: "done", count: done }

  return { kind: "empty" }
}

/** "22 min", "2h", "2h05": short enough to sit beside a name. */
export function formatSpan(from: Date, to: Date) {
  // Rounded up, so a session with seconds left still reads "1 min".
  const minutes = Math.max(
    1,
    Math.ceil((to.getTime() - from.getTime()) / 60_000)
  )

  if (minutes < 60) return `${minutes} min`

  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60

  return rest === 0 ? `${hours}h` : `${hours}h${String(rest).padStart(2, "0")}`
}
