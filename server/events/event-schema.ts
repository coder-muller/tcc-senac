import { differenceInCalendarDays, differenceInMinutes } from "date-fns"
import { z } from "zod"

import {
  eventTones,
  MAX_EVENT_DURATION_MINUTES,
  MIN_EVENT_DURATION_MINUTES,
} from "@/lib/calendar"

const emptyToNull = (value: unknown) => {
  if (value === null || value === undefined) {
    return null
  }

  if (typeof value === "string") {
    const trimmed = value.trim()
    return trimmed === "" ? null : trimmed
  }

  return value
}

const dateSchema = z.coerce
  .date("Data inválida")
  .refine((value) => !Number.isNaN(value.getTime()), "Data inválida")

const optionalDescriptionSchema = z.preprocess(
  emptyToNull,
  z
    .string()
    .trim()
    .max(500, "A descrição deve ter no máximo 500 caracteres")
    .nullable()
)

const optionalCustomerIdSchema = z.preprocess(
  emptyToNull,
  z.uuid("Cliente inválido").nullable()
)

/** Month grid is 42 days with an exclusive end. */
export const MAX_EVENT_RANGE_DAYS = 42

export const eventWriteSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Informe o título")
      .max(128, "O título deve ter no máximo 128 caracteres"),
    description: optionalDescriptionSchema,
    start: dateSchema,
    end: dateSchema,
    allDay: z.boolean(),
    tone: z.enum(eventTones),
    customerId: optionalCustomerIdSchema,
  })
  .superRefine((data, ctx) => {
    if (data.end <= data.start) {
      ctx.addIssue({
        code: "custom",
        path: ["end"],
        message: "O término deve ser posterior ao início",
      })
      return
    }

    if (data.allDay) {
      return
    }

    const duration = differenceInMinutes(data.end, data.start)

    if (duration < MIN_EVENT_DURATION_MINUTES) {
      ctx.addIssue({
        code: "custom",
        path: ["end"],
        message: "A duração mínima é de 15 minutos",
      })
    }

    if (duration > MAX_EVENT_DURATION_MINUTES) {
      ctx.addIssue({
        code: "custom",
        path: ["end"],
        message: "A duração máxima é de 12 horas",
      })
    }
  })

export const eventIdSchema = z.object({
  id: z.uuid("Evento inválido"),
})

export const createEventSchema = eventWriteSchema
export const updateEventSchema = eventIdSchema.merge(eventWriteSchema)

export const setEventWaitingSchema = eventIdSchema.extend({
  waiting: z.boolean(),
})

export const getEventsSchema = z
  .object({
    from: dateSchema,
    to: dateSchema,
  })
  .superRefine((data, ctx) => {
    if (data.from >= data.to) {
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: "O intervalo é inválido",
      })
      return
    }

    if (differenceInCalendarDays(data.to, data.from) > MAX_EVENT_RANGE_DAYS) {
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: "O intervalo é grande demais",
      })
    }
  })

export const UPCOMING_EVENTS_PAGE_SIZE = 50

const timeZoneSchema = z
  .string()
  .trim()
  .min(1, "Fuso horário inválido")
  .max(64, "Fuso horário inválido")
  .regex(/^[A-Za-z0-9_+\-/]+$/, "Fuso horário inválido")

const monthKeySchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mês inválido")

export const getCustomerUpcomingEventsSchema = z.object({
  customerId: z.uuid("Cliente inválido"),
  cursor: z
    .object({
      start: dateSchema,
      id: z.uuid("Evento inválido"),
    })
    .optional(),
  limit: z.coerce
    .number()
    .int("O limite deve ser um número inteiro")
    .min(1, "O limite deve ser maior que 0")
    .max(UPCOMING_EVENTS_PAGE_SIZE, "O limite deve ser no máximo 50")
    .default(UPCOMING_EVENTS_PAGE_SIZE),
})

export const getCustomerPastMonthsSchema = z.object({
  customerId: z.uuid("Cliente inválido"),
  timeZone: timeZoneSchema,
})

export const getCustomerMonthEventsSchema = z.object({
  customerId: z.uuid("Cliente inválido"),
  month: monthKeySchema,
  timeZone: timeZoneSchema,
})

export type EventWriteInput = z.input<typeof eventWriteSchema>
export type EventWriteData = z.output<typeof eventWriteSchema>

export type CreateEventInput = z.input<typeof createEventSchema>
export type CreateEventData = z.output<typeof createEventSchema>

export type UpdateEventInput = z.input<typeof updateEventSchema>
export type UpdateEventData = z.output<typeof updateEventSchema>

export type GetEventsInput = z.input<typeof getEventsSchema>
export type GetEventsData = z.output<typeof getEventsSchema>

export type GetCustomerUpcomingEventsInput = z.input<
  typeof getCustomerUpcomingEventsSchema
>
export type GetCustomerUpcomingEventsData = z.output<
  typeof getCustomerUpcomingEventsSchema
>

export type GetCustomerPastMonthsInput = z.input<
  typeof getCustomerPastMonthsSchema
>
export type GetCustomerPastMonthsData = z.output<
  typeof getCustomerPastMonthsSchema
>

export type GetCustomerMonthEventsInput = z.input<
  typeof getCustomerMonthEventsSchema
>
export type GetCustomerMonthEventsData = z.output<
  typeof getCustomerMonthEventsSchema
>

export type CustomerPastMonth = {
  month: string
  count: number
}

export type EventCursor = {
  start: Date
  id: string
}

export type SetEventWaitingInput = z.input<typeof setEventWaitingSchema>
export type SetEventWaitingData = z.output<typeof setEventWaitingSchema>

export type EventPermissions = {
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
  waitingEnabled: boolean
}
