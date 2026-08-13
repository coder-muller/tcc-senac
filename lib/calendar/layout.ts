import { addDays, differenceInCalendarDays, startOfDay } from "date-fns"

import { ALL_DAY_ROW_HEIGHT, HOUR_HEIGHT } from "@/lib/calendar/constants"
import type { CalendarEvent } from "@/lib/calendar/types"

export type LaidOutTimedEvent = {
  event: CalendarEvent
  top: number
  height: number
  left: number
  width: number
  column: number
  zIndex: number
}

export type LaidOutAllDayEvent = {
  event: CalendarEvent
  startCol: number
  span: number
  row: number
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function layoutTimedEvents(
  events: CalendarEvent[],
  day: Date
): LaidOutTimedEvent[] {
  const dayStart = startOfDay(day)
  const dayEnd = addDays(dayStart, 1)
  const dayStartMs = dayStart.getTime()
  const dayEndMs = dayEnd.getTime()

  const overlapping = events
    .filter(
      (event) =>
        !event.allDay &&
        event.start.getTime() < dayEndMs &&
        event.end.getTime() > dayStartMs
    )
    .map((event) => ({
      event,
      startMs: Math.max(event.start.getTime(), dayStartMs),
      endMs: Math.min(event.end.getTime(), dayEndMs),
    }))
    .sort((a, b) => a.startMs - b.startMs || b.endMs - a.endMs)

  const columnEnds: number[] = []
  const columns: number[] = []

  for (const item of overlapping) {
    let column = columnEnds.findIndex((end) => end <= item.startMs)

    if (column === -1) {
      column = columnEnds.length
      columnEnds.push(item.endMs)
    } else {
      columnEnds[column] = item.endMs
    }

    columns.push(column)
  }

  const maxColumn = Math.max(0, ...columns)
  const indent = Math.min(0.14, 0.55 / (maxColumn + 1))

  return overlapping.map((item, index) => {
    const column = columns[index]
    const left = column * indent
    const startMinutes = (item.startMs - dayStartMs) / 60_000
    const endMinutes = (item.endMs - dayStartMs) / 60_000

    return {
      event: item.event,
      top: (startMinutes / 60) * HOUR_HEIGHT,
      height: Math.max(((endMinutes - startMinutes) / 60) * HOUR_HEIGHT, 18),
      left,
      width: 1 - left - 0.03,
      column,
      zIndex: 10 + column,
    }
  })
}

export function layoutAllDayEvents(
  events: CalendarEvent[],
  rangeStart: Date,
  dayCount: number
): { items: LaidOutAllDayEvent[]; rowCount: number } {
  const rangeEnd = addDays(rangeStart, dayCount)

  const items = events
    .filter(
      (event) =>
        event.allDay && event.start < rangeEnd && event.end > rangeStart
    )
    .map((event) => {
      const startCol = clamp(
        differenceInCalendarDays(event.start, rangeStart),
        0,
        dayCount - 1
      )
      const exclusiveEnd = differenceInCalendarDays(event.end, rangeStart)
      const endCol = clamp(exclusiveEnd, startCol + 1, dayCount)

      return {
        event,
        startCol,
        span: endCol - startCol,
      }
    })
    .sort((a, b) => a.startCol - b.startCol || b.span - a.span)

  const rowEnds: number[] = []
  const laid: LaidOutAllDayEvent[] = []

  for (const item of items) {
    let row = rowEnds.findIndex((end) => end <= item.startCol)

    if (row === -1) {
      row = rowEnds.length
      rowEnds.push(item.startCol + item.span)
    } else {
      rowEnds[row] = item.startCol + item.span
    }

    laid.push({ ...item, row })
  }

  return {
    items: laid,
    rowCount: rowEnds.length,
  }
}

export function allDayTrackHeight(rowCount: number) {
  if (rowCount === 0) {
    return 8
  }

  return rowCount * ALL_DAY_ROW_HEIGHT + 10
}
