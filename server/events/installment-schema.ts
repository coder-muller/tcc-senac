import { z } from "zod"

import {
  MAX_INSTALLMENT_COUNT,
  MIN_INSTALLMENT_COUNT,
} from "@/lib/installments"
import { parseBRLAmount, parseDateValue } from "@/lib/formatters"
import { optionalPaymentMethodSchema } from "@/server/transactions/transaction-schema"

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/

const amountSchema = z.preprocess(
  (value) => (typeof value === "string" ? parseBRLAmount(value) : value),
  z
    .string("Informe o valor")
    .regex(/^\d{1,10}\.\d{2}$/, "Valor inválido")
    .refine((value) => value !== "0.00", "O valor deve ser maior que zero")
)

const dueDateSchema = z
  .string()
  .regex(dateOnlyPattern, "Data inválida")
  .refine((value) => parseDateValue(value) !== null, "Data inválida")

const occurredOnSchema = dueDateSchema

const installmentIdSchema = z.object({
  id: z.uuid("Parcela inválida"),
})

const installmentItemSchema = z.object({
  number: z
    .number("Número inválido")
    .int("O número deve ser um inteiro")
    .min(1, "Número inválido")
    .max(MAX_INSTALLMENT_COUNT, "Número inválido"),
  dueDate: dueDateSchema,
  amount: amountSchema,
})

export const createEventInstallmentsSchema = z
  .object({
    eventId: z.uuid("Evento inválido"),
    installments: z
      .array(installmentItemSchema)
      .min(
        MIN_INSTALLMENT_COUNT,
        "O parcelamento deve ter pelo menos 2 parcelas"
      )
      .max(
        MAX_INSTALLMENT_COUNT,
        "O parcelamento deve ter no máximo 24 parcelas"
      ),
    downPayment: z
      .object({
        paymentMethod: optionalPaymentMethodSchema,
      })
      .nullable(),
  })
  .superRefine((data, ctx) => {
    const count = data.installments.length
    const numbers = data.installments.map((item) => item.number)
    const unique = new Set(numbers)

    if (unique.size !== count) {
      ctx.addIssue({
        code: "custom",
        path: ["installments"],
        message: "As parcelas não podem ter números repetidos",
      })
      return
    }

    for (let number = 1; number <= count; number += 1) {
      if (!unique.has(number)) {
        ctx.addIssue({
          code: "custom",
          path: ["installments"],
          message: "A numeração das parcelas deve ser sequencial a partir de 1",
        })
        return
      }
    }
  })

export const createEventPendingPaymentSchema = z.object({
  eventId: z.uuid("Evento inválido"),
  dueDate: dueDateSchema,
  amount: amountSchema,
})

export const getCustomerInstallmentsSchema = z.object({
  customerId: z.uuid("Cliente inválido"),
})

export const updateEventInstallmentSchema = installmentIdSchema.extend({
  dueDate: dueDateSchema,
  amount: amountSchema,
})

export const deleteEventInstallmentSchema = installmentIdSchema

export const deleteEventInstallmentsSchema = z.object({
  eventId: z.uuid("Evento inválido"),
})

export const payEventInstallmentSchema = installmentIdSchema.extend({
  occurredOn: occurredOnSchema,
  amount: amountSchema,
  paymentMethod: optionalPaymentMethodSchema,
})

export const unpayEventInstallmentSchema = installmentIdSchema

export type CreateEventInstallmentsInput = z.input<
  typeof createEventInstallmentsSchema
>
export type CreateEventInstallmentsData = z.output<
  typeof createEventInstallmentsSchema
>

export type CreateEventPendingPaymentInput = z.input<
  typeof createEventPendingPaymentSchema
>
export type CreateEventPendingPaymentData = z.output<
  typeof createEventPendingPaymentSchema
>

export type GetCustomerInstallmentsInput = z.input<
  typeof getCustomerInstallmentsSchema
>
export type GetCustomerInstallmentsData = z.output<
  typeof getCustomerInstallmentsSchema
>

export type UpdateEventInstallmentInput = z.input<
  typeof updateEventInstallmentSchema
>
export type UpdateEventInstallmentData = z.output<
  typeof updateEventInstallmentSchema
>

export type DeleteEventInstallmentInput = z.input<
  typeof deleteEventInstallmentSchema
>
export type DeleteEventInstallmentData = z.output<
  typeof deleteEventInstallmentSchema
>

export type DeleteEventInstallmentsInput = z.input<
  typeof deleteEventInstallmentsSchema
>
export type DeleteEventInstallmentsData = z.output<
  typeof deleteEventInstallmentsSchema
>

export type PayEventInstallmentInput = z.input<typeof payEventInstallmentSchema>
export type PayEventInstallmentData = z.output<typeof payEventInstallmentSchema>

export type UnpayEventInstallmentInput = z.input<
  typeof unpayEventInstallmentSchema
>
export type UnpayEventInstallmentData = z.output<
  typeof unpayEventInstallmentSchema
>
