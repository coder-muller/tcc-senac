import { differenceInCalendarDays } from "date-fns"
import { z } from "zod"

import { MAX_SERIES_RANGE_DAYS, MAX_SERIES_SESSIONS } from "@/lib/calendar"
import { parseBRLAmount, parseDateValue } from "@/lib/formatters"
import { optionalPaymentMethodSchema } from "@/server/transactions/transaction-schema"

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/

const dateSchema = z.coerce
  .date("Data inválida")
  .refine((value) => !Number.isNaN(value.getTime()), "Data inválida")

const dateOnlySchema = z
  .string()
  .regex(dateOnlyPattern, "Data inválida")
  .refine((value) => parseDateValue(value) !== null, "Data inválida")

const amountSchema = z.preprocess(
  (value) => (typeof value === "string" ? parseBRLAmount(value) : value),
  z
    .string("Informe o valor")
    .regex(/^\d{1,10}\.\d{2}$/, "Valor inválido")
    .refine((value) => value !== "0.00", "O valor deve ser maior que zero")
)

const sessionSchema = z
  .object({
    start: dateSchema,
    end: dateSchema,
    dueDate: dateOnlySchema,
  })
  .refine((session) => session.end > session.start, {
    path: ["end"],
    message: "O término deve ser posterior ao início",
  })

export const createEventSeriesSchema = z
  .object({
    customerId: z.uuid("Cliente inválido"),
    sessions: z
      .array(sessionSchema)
      .min(1, "O pacote precisa de pelo menos uma sessão")
      .max(
        MAX_SERIES_SESSIONS,
        `O pacote pode ter no máximo ${MAX_SERIES_SESSIONS} sessões`
      ),
    /** Per session. */
    amount: amountSchema,
    payment: z
      .object({
        occurredOn: dateOnlySchema,
        paymentMethod: optionalPaymentMethodSchema,
      })
      .nullable(),
  })
  .superRefine((data, ctx) => {
    const sorted = [...data.sessions].sort(
      (a, b) => a.start.getTime() - b.start.getTime()
    )
    const first = sorted[0]
    const last = sorted[sorted.length - 1]

    if (
      first &&
      last &&
      differenceInCalendarDays(last.start, first.start) > MAX_SERIES_RANGE_DAYS
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["sessions"],
        message: "O período do pacote é grande demais",
      })
    }

    const starts = new Set(sorted.map((session) => session.start.getTime()))

    if (starts.size !== sorted.length) {
      ctx.addIssue({
        code: "custom",
        path: ["sessions"],
        message: "Há sessões no mesmo horário",
      })
    }
  })

export const deleteEventSeriesSchema = z.object({
  /** Any event of the package; the whole series goes with it. */
  id: z.uuid("Evento inválido"),
})

export const payEventInstallmentsSchema = z.object({
  ids: z
    .array(z.uuid("Parcela inválida"))
    .min(1, "Selecione pelo menos uma parcela")
    .max(100, "Selecione no máximo 100 parcelas"),
  occurredOn: dateOnlySchema,
  paymentMethod: optionalPaymentMethodSchema,
})

export type CreateEventSeriesInput = z.input<typeof createEventSeriesSchema>
export type CreateEventSeriesData = z.output<typeof createEventSeriesSchema>

export type DeleteEventSeriesInput = z.input<typeof deleteEventSeriesSchema>

export type PayEventInstallmentsInput = z.input<
  typeof payEventInstallmentsSchema
>
