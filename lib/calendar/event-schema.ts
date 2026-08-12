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
    allDay: z.boolean(),
    startTime: z.string(),
    duration: z.union([
      z.literal(15),
      z.literal(30),
      z.literal(60),
      z.literal(90),
    ]),
    tone: z.enum(eventTones),
  })
  .superRefine((data, ctx) => {
    if (data.allDay) return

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
