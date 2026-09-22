import {
  addDays,
  addMinutes,
  differenceInMinutes,
  isSameDay,
  startOfDay,
} from "date-fns"

import {
  parseDateValue,
  parseTimeValue,
  toDateValue,
  toTimeValue,
} from "@/lib/formatters"

import {
  MAX_EVENT_DURATION_MINUTES,
  MIN_EVENT_DURATION_MINUTES,
  type CreateEventFormData,
  type CreateEventFormInput,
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
    endDate: toDateValue(date),
    allDay,
    startTime: toTimeValue(start.getHours(), start.getMinutes()),
    duration: 60,
    tone: "session",
  }
}

export function createEventFromForm(
  data: CreateEventFormData,
  id = crypto.randomUUID()
): CalendarEvent {
  const date = parseDateValue(data.date)

  if (!date) {
    throw new Error("Data inválida")
  }

  let start: Date
  let end: Date

  if (data.allDay) {
    const endDate = parseDateValue(data.endDate)

    if (!endDate) {
      throw new Error("Data final inválida")
    }

    start = startOfDay(date)
    end = addDays(startOfDay(endDate), 1)
  } else {
    const time = parseTimeValue(data.startTime)

    if (!time) {
      throw new Error("Horário inválido")
    }

    start = atMinutes(date, time.hours * 60 + time.minutes)
    end = addMinutes(start, data.duration)
  }

  return {
    id,
    title: data.customer?.name ?? data.title,
    start,
    end,
    allDay: data.allDay,
    tone: data.tone,
    description: data.description ?? undefined,
    customerId: data.customer?.id,
    customer: data.customer?.name,
    confirmationToken: crypto.randomUUID().replaceAll("-", ""),
  }
}

export function getEventFormValues(event: CalendarEvent): CreateEventFormInput {
  const customer =
    event.customerId && event.customer
      ? { id: event.customerId, name: event.customer }
      : null

  if (event.allDay) {
    return {
      customer,
      title: event.title,
      description: event.description ?? "",
      date: toDateValue(event.start),
      endDate: toDateValue(addDays(event.end, -1)),
      allDay: true,
      startTime: toTimeValue(DEFAULT_HOUR, 0),
      duration: 60,
      tone: event.tone,
    }
  }

  const duration = Math.min(
    MAX_EVENT_DURATION_MINUTES,
    Math.max(
      MIN_EVENT_DURATION_MINUTES,
      differenceInMinutes(event.end, event.start)
    )
  )

  return {
    customer,
    title: event.title,
    description: event.description ?? "",
    date: toDateValue(event.start),
    endDate: toDateValue(event.start),
    allDay: false,
    startTime: toTimeValue(event.start.getHours(), event.start.getMinutes()),
    duration,
    tone: event.tone,
  }
}

export function formatEndTime(
  startTime: string,
  duration: number
): string | null {
  const parsed = parseTimeValue(startTime)

  if (!parsed) return null

  const start = atMinutes(new Date(), parsed.hours * 60 + parsed.minutes)
  const end = addMinutes(start, duration)

  return toTimeValue(end.getHours(), end.getMinutes())
}

export function durationFromTimes(
  startTime: string,
  endTime: string
): number | null {
  const start = parseTimeValue(startTime)
  const end = parseTimeValue(endTime)

  if (!start || !end) return null

  let diff = end.hours * 60 + end.minutes - (start.hours * 60 + start.minutes)

  if (diff <= 0) {
    diff += 24 * 60
  }

  if (diff < MIN_EVENT_DURATION_MINUTES || diff > MAX_EVENT_DURATION_MINUTES) {
    return null
  }

  return diff
}
