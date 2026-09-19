import { differenceInMinutes } from "date-fns"

import type { CalendarEvent } from "./types"

/** How far an edit of one session of a package reaches. */
export const seriesEditScopes = ["one", "following", "all"] as const
export type SeriesEditScope = (typeof seriesEditScopes)[number]

export const seriesEditScopeLabels: Record<SeriesEditScope, string> = {
  one: "Só esta",
  following: "Esta e as próximas",
  all: "Todas do pacote",
}

/** One session of a package as the scope step sees it. */
export type SeriesSessionSummary = {
  id: string
  start: Date
  end: Date
  allDay: boolean
  canceled: boolean
}

/**
 * The fields of a session that reach the rest of the package. Date, customer
 * and title never do: a session keeps its own day and belongs to whoever
 * bought the package.
 */
export type SeriesPropagatedChange =
  "tone" | "description" | "allDay" | "time" | "duration"

const minutesOfDay = (date: Date) => date.getHours() * 60 + date.getMinutes()

const normalizeDescription = (value: string | null | undefined) =>
  value?.trim() || null

/**
 * Which of the propagated fields differ between the session as it is and as
 * the form left it. Runs on the client to decide whether the scope step is
 * worth asking; the server does the same comparison before writing.
 */
export function getSeriesPropagatedChanges(
  previous: CalendarEvent,
  next: CalendarEvent
): SeriesPropagatedChange[] {
  const changes: SeriesPropagatedChange[] = []

  if (previous.tone !== next.tone) changes.push("tone")

  if (
    normalizeDescription(previous.description) !==
    normalizeDescription(next.description)
  ) {
    changes.push("description")
  }

  if (previous.allDay !== next.allDay) changes.push("allDay")

  if (next.allDay) return changes

  // A session that was all-day has no clock to measure a shift from, so the
  // new time is what the others receive; the all-day change already says so.
  if (previous.allDay) return changes

  if (minutesOfDay(previous.start) !== minutesOfDay(next.start)) {
    changes.push("time")
  }

  if (
    differenceInMinutes(previous.end, previous.start) !==
    differenceInMinutes(next.end, next.start)
  ) {
    changes.push("duration")
  }

  return changes
}

/**
 * A clock difference folded into (-12 h, +12 h], so a session pushed from
 * 23:00 to 00:15 of the next day reads as +75 min rather than a day back.
 */
export function normalizeMinutesShift(minutes: number) {
  const day = 24 * 60
  const folded = ((minutes % day) + day) % day

  return folded > day / 2 ? folded - day : folded
}

/** "+1 h", "-30 min", "+1 h 15" — how far the time moved. */
export function formatMinutesShift(minutes: number) {
  const sign = minutes < 0 ? "-" : "+"
  const abs = Math.abs(minutes)
  const hours = Math.floor(abs / 60)
  const rest = abs % 60

  if (hours === 0) return `${sign}${rest} min`
  if (rest === 0) return `${sign}${hours} h`

  return `${sign}${hours} h ${String(rest).padStart(2, "0")}`
}
