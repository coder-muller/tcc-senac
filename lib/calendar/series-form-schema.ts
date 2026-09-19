import { z } from "zod"

import type { PaymentMethod } from "@/lib/db/schema"
import { parseDateValue, parseTimeValue } from "@/lib/formatters"
import { unmaskBRL } from "@/lib/masks"
import { paymentMethodSchema } from "@/server/transactions/transaction-schema"

import {
  MAX_EVENT_DURATION_MINUTES,
  MIN_EVENT_DURATION_MINUTES,
} from "./event-schema"
import {
  isSeriesRangeTooLong,
  isSeriesWeekday,
  type SeriesWeekday,
} from "./series"

export const SERIES_RANGE_ERROR = "O período do pacote é de no máximo 3 meses"

const dateField = z
  .string()
  .refine((value) => parseDateValue(value) !== null, "Data inválida")

export const seriesDueModes = ["session", "single"] as const
export type SeriesDueMode = (typeof seriesDueModes)[number]

export const seriesDueModeLabels: Record<SeriesDueMode, string> = {
  session: "No dia de cada sessão",
  single: "Data única",
}

export const seriesFormSchema = z
  .object({
    customer: z
      .object({
        id: z.string().min(1),
        name: z.string().min(1),
      })
      .nullable()
      .refine((value) => value !== null, "Escolha o cliente"),
    fromDate: dateField,
    toDate: dateField,
    days: z
      .array(
        z.object({
          weekday: z.custom<SeriesWeekday>(
            (value) => typeof value === "number" && isSeriesWeekday(value),
            "Dia inválido"
          ),
          time: z
            .string()
            .refine(
              (value) => parseTimeValue(value) !== null,
              "Horário inválido"
            ),
        })
      )
      .min(1, "Adicione pelo menos um dia"),
    duration: z
      .number()
      .int("A duração deve ser um número inteiro")
      .min(MIN_EVENT_DURATION_MINUTES, "A duração mínima é de 15 minutos")
      .max(MAX_EVENT_DURATION_MINUTES, "A duração máxima é de 12 horas"),
    amount: z
      .string()
      .trim()
      .min(1, "Informe o valor da sessão")
      .refine((value) => {
        const amount = unmaskBRL(value)
        return amount !== "" && amount !== "0.00"
      }, "O valor deve ser maior que zero"),
    dueMode: z.enum(seriesDueModes),
    dueDate: z.string(),
    paid: z.boolean(),
    occurredOn: z.string(),
    paymentMethod: paymentMethodSchema.nullable(),
  })
  .superRefine((data, ctx) => {
    const from = parseDateValue(data.fromDate)
    const to = parseDateValue(data.toDate)

    if (from && to && to < from) {
      ctx.addIssue({
        code: "custom",
        path: ["toDate"],
        message: "O fim deve ser igual ou posterior ao início",
      })
    } else if (isSeriesRangeTooLong(data.fromDate, data.toDate)) {
      ctx.addIssue({
        code: "custom",
        path: ["toDate"],
        message: SERIES_RANGE_ERROR,
      })
    }

    const seen = new Set<string>()

    for (const [index, day] of data.days.entries()) {
      const key = `${day.weekday}:${day.time}`

      if (seen.has(key)) {
        ctx.addIssue({
          code: "custom",
          path: ["days", index, "time"],
          message: "Dia e horário repetidos",
        })
      }

      seen.add(key)
    }

    if (data.dueMode === "single" && parseDateValue(data.dueDate) === null) {
      ctx.addIssue({
        code: "custom",
        path: ["dueDate"],
        message: "Informe o vencimento",
      })
    }

    if (data.paid && parseDateValue(data.occurredOn) === null) {
      ctx.addIssue({
        code: "custom",
        path: ["occurredOn"],
        message: "Informe a data do pagamento",
      })
    }
  })

export type SeriesFormValues = {
  customer: { id: string; name: string } | null
  fromDate: string
  toDate: string
  days: { weekday: SeriesWeekday; time: string }[]
  duration: number
  amount: string
  dueMode: SeriesDueMode
  dueDate: string
  paid: boolean
  occurredOn: string
  paymentMethod: PaymentMethod | null
}

export type SeriesFormInput = z.input<typeof seriesFormSchema>
export type SeriesFormData = z.output<typeof seriesFormSchema>
