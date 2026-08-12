import { z } from "zod"

import { parseDateValue, parseTimeValue } from "@/lib/formatters"

import { eventTones } from "./types"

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

export const eventDurations = [15, 30, 60, 90] as const

export type EventDuration = (typeof eventDurations)[number]

export const MAX_EVENT_DURATION_MINUTES = 12 * 60
export const MIN_EVENT_DURATION_MINUTES = 15

export function isPresetDuration(value: number): value is EventDuration {
  return (eventDurations as readonly number[]).includes(value)
}

export const createEventFormSchema = z
  .object({
    customer: z
      .object({
        id: z.string().min(1),
        name: z.string().min(1),
      })
      .nullable(),
    title: z
      .string()
      .trim()
      .min(1, "Informe o título")
      .max(128, "O título deve ter no máximo 128 caracteres"),
    description: z.preprocess(
      emptyToNull,
      z
        .string()
        .trim()
        .max(500, "A descrição deve ter no máximo 500 caracteres")
        .nullable()
    ),
    date: z
      .string()
      .refine((value) => parseDateValue(value) !== null, "Data inválida"),
    endDate: z.string(),
    allDay: z.boolean(),
    startTime: z.string(),
    duration: z
      .number()
      .int("A duração deve ser um número inteiro")
      .min(MIN_EVENT_DURATION_MINUTES, "A duração mínima é de 15 minutos")
      .max(MAX_EVENT_DURATION_MINUTES, "A duração máxima é de 12 horas"),
    tone: z.enum(eventTones),
  })
  .superRefine((data, ctx) => {
    if (data.allDay) {
      const start = parseDateValue(data.date)
      const end = parseDateValue(data.endDate)

      if (!end) {
        ctx.addIssue({
          code: "custom",
          path: ["endDate"],
          message: "Data final inválida",
        })
        return
      }

      if (start && end < start) {
        ctx.addIssue({
          code: "custom",
          path: ["endDate"],
          message: "A data final deve ser igual ou posterior à inicial",
        })
      }

      return
    }

    if (!parseTimeValue(data.startTime)) {
      ctx.addIssue({
        code: "custom",
        path: ["startTime"],
        message: "Horário inválido",
      })
    }
  })

export type CreateEventFormInput = z.input<typeof createEventFormSchema>
export type CreateEventFormData = z.output<typeof createEventFormSchema>
