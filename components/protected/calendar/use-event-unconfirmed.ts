"use client"

import { needsConfirmation, type CalendarEvent } from "@/lib/calendar"

import { useCalendarNow } from "./use-calendar-now"

/**
 * Whether the event should wear the dashed fence: only with the feature on,
 * and only while an answer is still worth having. Reads the shared clock so
 * the blocks settle on the same "today" without threading a date through the
 * whole calendar.
 */
export function useEventUnconfirmed(
  event: CalendarEvent,
  confirmationsEnabled: boolean
) {
  const now = useCalendarNow()

  if (!confirmationsEnabled || now === null) {
    return false
  }

  return needsConfirmation(event, now)
}

/**
 * A dashed fence in the event's own colour. Drawn as an inset outline so it
 * never shifts the block by a pixel and never gets clipped.
 */
export const unconfirmedFenceClassName =
  "outline-1 outline-dashed outline-offset-[-1px] outline-(--event-accent)/45"
