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

const MIN_EVENT_YEAR = 1900
const MAX_EVENT_YEAR = 2200

/** Bounded so a wild year is a form error, not a Postgres timestamp failure. */
export const dateSchema = z.coerce
  .date("Data inválida")
  .refine((value) => !Number.isNaN(value.getTime()), "Data inválida")
  .refine(
    (value) =>
      value.getUTCFullYear() >= MIN_EVENT_YEAR &&
      value.getUTCFullYear() <= MAX_EVENT_YEAR,
    `A data deve estar entre os anos ${MIN_EVENT_YEAR} e ${MAX_EVENT_YEAR}`
  )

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

export const setEventCanceledSchema = eventIdSchema.extend({
  canceled: z.boolean(),
})

export const setEventConfirmedSchema = eventIdSchema.extend({
  confirmed: z.boolean(),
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

export const CUSTOMER_AGENDA_PAGE_SIZE = 20

export const customerAgendaFilters = [
  "all",
  "upcoming",
  "past",
  "canceled",
] as const
export type CustomerAgendaFilter = (typeof customerAgendaFilters)[number]

export const customerAgendaSorts = ["date", "recent", "oldest"] as const
export type CustomerAgendaSort = (typeof customerAgendaSorts)[number]

export const getCustomerAgendaSchema = z.object({
  customerId: z.uuid("Cliente inválido"),
  filter: z.enum(customerAgendaFilters, "Filtro inválido").default("all"),
  sort: z.enum(customerAgendaSorts, "Ordenação inválida").default("date"),
  search: z
    .string()
    .trim()
    .max(128, "A busca deve ter no máximo 128 caracteres")
    .optional()
    .transform((value) => value || undefined),
  page: z.coerce
    .number()
    .int("A página deve ser um número inteiro")
    .min(1, "A página deve ser maior que 0")
    .default(1),
  limit: z.coerce
    .number()
    .int("O limite deve ser um número inteiro")
    .min(1, "O limite deve ser maior que 0")
    .max(100, "O limite deve ser no máximo 100")
    .default(CUSTOMER_AGENDA_PAGE_SIZE),
})

export type EventWriteInput = z.input<typeof eventWriteSchema>
export type EventWriteData = z.output<typeof eventWriteSchema>

export type CreateEventInput = z.input<typeof createEventSchema>
export type CreateEventData = z.output<typeof createEventSchema>

export type UpdateEventInput = z.input<typeof updateEventSchema>
export type UpdateEventData = z.output<typeof updateEventSchema>

export type GetEventsInput = z.input<typeof getEventsSchema>
export type GetEventsData = z.output<typeof getEventsSchema>

export type GetCustomerAgendaInput = z.input<typeof getCustomerAgendaSchema>

export type SetEventWaitingInput = z.input<typeof setEventWaitingSchema>
export type SetEventWaitingData = z.output<typeof setEventWaitingSchema>

export type SetEventCanceledInput = z.input<typeof setEventCanceledSchema>
export type SetEventCanceledData = z.output<typeof setEventCanceledSchema>

export type SetEventConfirmedInput = z.input<typeof setEventConfirmedSchema>
export type SetEventConfirmedData = z.output<typeof setEventConfirmedSchema>

export type EventPermissions = {
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
  waitingEnabled: boolean
  sessionsEnabled: boolean
  confirmationsEnabled: boolean
}
