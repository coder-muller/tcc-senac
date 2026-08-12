import { addDays, addMinutes, isSameDay, startOfDay } from "date-fns"

import {
  parseDateValue,
  parseTimeValue,
  toDateValue,
  toTimeValue,
} from "@/lib/formatters"

import type {
  CreateEventFormData,
  CreateEventFormInput,
  EventDuration,
} from "./event-schema"
import type { CalendarEvent } from "./types"

export type CreateEventPrefill = {
  date: Date
  allDay?: boolean
  start?: Date
}

const STEP_MINUTES = 15
const DEFAULT_HOUR = 9

function atMinutes(date: Date, totalMinutes: number) {
  const next = new Date(date)
  next.setHours(Math.floor(totalMinutes / 60), totalMinutes % 60, 0, 0)
  return next
}

export function snapToStep(date: Date, stepMinutes = STEP_MINUTES) {
  const minutes = date.getHours() * 60 + date.getMinutes()
  const snapped = Math.round(minutes / stepMinutes) * stepMinutes
  const clamped = Math.min(Math.max(snapped, 0), 24 * 60 - stepMinutes)
  return atMinutes(date, clamped)
}

export function nextTimeSlot(from = new Date(), stepMinutes = STEP_MINUTES) {
  const minutes = from.getHours() * 60 + from.getMinutes()
  const snapped = Math.ceil(minutes / stepMinutes) * stepMinutes
  const clamped = Math.min(snapped, 24 * 60 - stepMinutes)
  return atMinutes(from, clamped)
}

export function getCreateEventDefaults(
  visibleDate: Date,
  now = new Date(),
  prefill?: CreateEventPrefill
): CreateEventFormInput {
  const date = prefill?.date ?? visibleDate
  const allDay = prefill?.allDay ?? false
  const start =
    prefill?.start ??
    (isSameDay(date, now)
      ? nextTimeSlot(now)
      : atMinutes(date, DEFAULT_HOUR * 60))

  return {
    customer: null,
    title: "",
    description: "",
    date: toDateValue(date),
    allDay,
    startTime: toTimeValue(start.getHours(), start.getMinutes()),
    duration: 60,
    tone: "session",
  }
}

export function createEventFromForm(data: CreateEventFormData): CalendarEvent {
  const date = parseDateValue(data.date)

  if (!date) {
    throw new Error("Data inválida")
  }

  let start: Date
  let end: Date

  if (data.allDay) {
    start = startOfDay(date)
    end = addDays(start, 1)
  } else {
    const time = parseTimeValue(data.startTime)

    if (!time) {
      throw new Error("Horário inválido")
    }

    start = atMinutes(date, time.hours * 60 + time.minutes)
    end = addMinutes(start, data.duration)
  }

  return {
    id: crypto.randomUUID(),
    title: data.customer?.name ?? data.title,
    start,
    end,
    allDay: data.allDay,
    tone: data.tone,
    description: data.description ?? undefined,
    customerId: data.customer?.id,
    customer: data.customer?.name,
  }
}

export function formatEndTime(
  startTime: string,
  duration: EventDuration
): string | null {
  const parsed = parseTimeValue(startTime)

  if (!parsed) return null

  const start = atMinutes(new Date(), parsed.hours * 60 + parsed.minutes)
  const end = addMinutes(start, duration)

  return toTimeValue(end.getHours(), end.getMinutes())
}
