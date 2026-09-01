import { z } from "zod"

import { parseBRLAmount, parseDateValue } from "@/lib/formatters"

import { optionalPaymentMethodSchema } from "@/server/transactions/transaction-schema"

import { eventIdSchema } from "./event-schema"

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/

const amountSchema = z.preprocess(
  (value) => (typeof value === "string" ? parseBRLAmount(value) : value),
  z
    .string("Informe o valor")
    .regex(/^\d{1,10}\.\d{2}$/, "Valor inválido")
    .refine((value) => value !== "0.00", "O valor deve ser maior que zero")
)

const occurredOnSchema = z
  .string()
  .regex(dateOnlyPattern, "Data inválida")
  .refine((value) => parseDateValue(value) !== null, "Data inválida")

export const createEventPaymentSchema = eventIdSchema.extend({
  occurredOn: occurredOnSchema,
  amount: amountSchema,
  paymentMethod: optionalPaymentMethodSchema,
})

/**
 * `transactionId` narrows the delete to one row. An event can carry more than
 * one payment (imports do not rebuild installment links), so callers that know
 * which one they mean must say so instead of relying on the event alone.
 */
export const deleteEventPaymentSchema = eventIdSchema.extend({
  transactionId: z.uuid("Pagamento inválido").nullish(),
})

export type CreateEventPaymentInput = z.input<typeof createEventPaymentSchema>
export type CreateEventPaymentData = z.output<typeof createEventPaymentSchema>

export type DeleteEventPaymentInput = z.input<typeof deleteEventPaymentSchema>
export type DeleteEventPaymentData = z.output<typeof deleteEventPaymentSchema>
