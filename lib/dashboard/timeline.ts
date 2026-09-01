import {
  addDays,
  addMinutes,
  differenceInCalendarDays,
  setHours,
  setMinutes,
  startOfDay,
} from "date-fns"

import {
  HOURS_IN_DAY,
  minutesFromStartOfDay,
  type CalendarEvent,
} from "@/lib/calendar"

export const TIMELINE_HOUR_WIDTH = 160
export const TIMELINE_DAY_WIDTH = HOURS_IN_DAY * TIMELINE_HOUR_WIDTH
export const TIMELINE_SLOT_MINUTES = 30
export const TIMELINE_MIN_EVENT_WIDTH = 64
export const TIMELINE_LANE_HEIGHT = 96
export const TIMELINE_LANE_GAP = 10
export const TIMELINE_MAX_LANES_HEIGHT = 560
export const TIMELINE_DEFAULT_ANCHOR_HOUR = 8

export type LaidOutTimelineEvent = {
  event: CalendarEvent
  left: number
  width: number
  lane: number
}

export type WeekTimelineLayout = {
  items: LaidOutTimelineEvent[]
  laneCount: number
}

/**
 * Offset in pixels from the start of the week. Days are measured one by one
 * instead of by raw elapsed time so a DST day still lines up with its own
 * column - a 23h day would otherwise drag every later day an hour to the left.
 */
export function timelineOffset(date: Date, weekStart: Date): number {
  const dayIndex = differenceInCalendarDays(date, weekStart)
  const minutes = minutesFromStartOfDay(date)

  return dayIndex * TIMELINE_DAY_WIDTH + (minutes / 60) * TIMELINE_HOUR_WIDTH
}

/**
 * The inverse of `timelineOffset`: the offset is clamped to the rendered week
 * so the far right edge still lands on its last day, and the time is set on the
 * clock rather than added to midnight - on a DST day, elapsed minutes would
 * answer with an hour the reader never clicked on.
 */
export function timelineDateAt(
  offset: number,
  weekStart: Date,
  dayCount: number
): Date {
  const clamped = Math.min(
    Math.max(offset, 0),
    dayCount * TIMELINE_DAY_WIDTH - 1
  )
  const dayIndex = Math.floor(clamped / TIMELINE_DAY_WIDTH)
  const withinDay = clamped - dayIndex * TIMELINE_DAY_WIDTH
  const minutes = (withinDay / TIMELINE_HOUR_WIDTH) * 60
  const hours = Math.floor(minutes / 60)
  const day = startOfDay(addDays(weekStart, dayIndex))

  return setMinutes(setHours(day, hours), Math.round(minutes - hours * 60))
}

export function snapTimelineOffset(offset: number): number {
  const slotWidth = (TIMELINE_SLOT_MINUTES / 60) * TIMELINE_HOUR_WIDTH

  return Math.floor(offset / slotWidth) * slotWidth
}

/** A quiet week still gets the full stage instead of collapsing to one strip. */
export const TIMELINE_MIN_LANES = 3

export function lanesHeight(laneCount: number): number {
  const lanes = Math.max(laneCount, TIMELINE_MIN_LANES)

  return lanes * TIMELINE_LANE_HEIGHT + (lanes - 1) * TIMELINE_LANE_GAP
}

export function laneTop(lane: number): number {
  return lane * (TIMELINE_LANE_HEIGHT + TIMELINE_LANE_GAP)
}

/**
 * Lanes are assigned across the whole week rather than per day so the grid
 * keeps a stable height while scrolling - a busy Thursday would otherwise make
 * every other day jump as it comes into view.
 */
export function layoutWeekTimeline(
  events: CalendarEvent[],
  weekStart: Date,
  dayCount: number
): WeekTimelineLayout {
  const weekEnd = addDays(weekStart, dayCount)
  const totalWidth = dayCount * TIMELINE_DAY_WIDTH

  const placed = events
    .filter(
      (event) => !event.allDay && event.start < weekEnd && event.end > weekStart
    )
    .map((event) => {
      const left = Math.max(timelineOffset(event.start, weekStart), 0)
      const right = Math.min(timelineOffset(event.end, weekStart), totalWidth)
      const width = Math.max(right - left, TIMELINE_MIN_EVENT_WIDTH)

      return { event, left, width }
    })
    .sort(
      (a, b) =>
        a.left - b.left ||
        b.width - a.width ||
        a.event.id.localeCompare(b.event.id)
    )

  // Compared against the painted width, not the real end: two back-to-back
  // 10min events both grow to the minimum width and would otherwise overlap.
  const laneEnds: number[] = []
  const items = placed.map((item) => {
    let lane = laneEnds.findIndex((end) => end <= item.left)

    if (lane === -1) {
      lane = laneEnds.length
    }

    laneEnds[lane] = item.left + item.width

    return { ...item, lane }
  })

  return { items, laneCount: laneEnds.length }
}

/**
 * Where the track should park when a day is picked. Landing on midnight would
 * mean staring at empty small hours, so aim at the day's first event instead.
 */
export function timelineDayAnchor(
  events: CalendarEvent[],
  day: Date,
  now: Date
): Date {
  const dayStart = startOfDay(day)
  const dayEnd = addDays(dayStart, 1)

  if (now >= dayStart && now < dayEnd) {
    return now
  }

  const firstEvent = events
    .filter(
      (event) => !event.allDay && event.start < dayEnd && event.end > dayStart
    )
    .reduce<Date | null>((earliest, event) => {
      const start = event.start < dayStart ? dayStart : event.start

      return earliest === null || start < earliest ? start : earliest
    }, null)

  return firstEvent ?? addMinutes(dayStart, TIMELINE_DEFAULT_ANCHOR_HOUR * 60)
}

/**
 * The day filling most of the viewport, so the strip highlight does not flip
 * back and forth while a day boundary sits near the left edge.
 */
export function dominantDayIndex(
  scrollLeft: number,
  viewportWidth: number,
  dayCount: number
): number {
  const viewStart = scrollLeft
  const viewEnd = scrollLeft + viewportWidth
  let bestIndex = 0
  let bestVisible = -1

  for (let index = 0; index < dayCount; index += 1) {
    const dayStart = index * TIMELINE_DAY_WIDTH
    const dayEnd = dayStart + TIMELINE_DAY_WIDTH
    const visible = Math.min(viewEnd, dayEnd) - Math.max(viewStart, dayStart)

    if (visible > bestVisible) {
      bestVisible = visible
      bestIndex = index
    }
  }

  return bestIndex
}
