import { addDays, startOfDay } from "date-fns"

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

/**
 * The bar runs from the first booking of the day to the end of the last, so
 * its two ends are the day's real opening and closing times.
 */
export function dayBarRange(
  timed: CalendarEvent[],
  day: Date
): DayBarRange | null {
  if (timed.length === 0) return null

  let start = clampToDay(timed[0].start, day)
  let end = clampToDay(timed[0].end, day)

  for (const event of timed) {
    const eventStart = clampToDay(event.start, day)
    const eventEnd = clampToDay(event.end, day)

    if (eventStart < start) start = eventStart
    if (eventEnd > end) end = eventEnd
  }

  return end > start ? { start, end } : null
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
