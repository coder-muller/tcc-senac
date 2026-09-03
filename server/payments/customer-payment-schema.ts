import { z } from "zod"

import { parseBRLAmount, parseDateValue } from "@/lib/formatters"
import {
  MAX_INSTALLMENT_COUNT,
  MIN_INSTALLMENT_COUNT,
} from "@/lib/installments"
import {
  optionalPaymentMethodSchema,
  transactionFormSchema,
} from "@/server/transactions/transaction-schema"

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/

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

/** The three shapes a receipt booked on a customer can take. */
export const customerPaymentKinds = ["paid", "pending", "installments"] as const

export type CustomerPaymentKind = (typeof customerPaymentKinds)[number]

const baseSchema = z.object({
  customerId: z.uuid("Cliente inválido"),
  description: transactionFormSchema.shape.description,
  categoryId: transactionFormSchema.shape.categoryId,
})

const installmentItemSchema = z.object({
  number: z
    .number("Número inválido")
    .int("O número deve ser um inteiro")
    .min(1, "Número inválido")
    .max(MAX_INSTALLMENT_COUNT, "Número inválido"),
  dueDate: dateOnlySchema,
  amount: amountSchema,
})

export const createCustomerPaymentSchema = z.discriminatedUnion("kind", [
  baseSchema.extend({
    kind: z.literal("paid"),
    occurredOn: dateOnlySchema,
    amount: amountSchema,
    paymentMethod: optionalPaymentMethodSchema,
  }),
  baseSchema.extend({
    kind: z.literal("pending"),
    dueDate: dateOnlySchema,
    amount: amountSchema,
  }),
  baseSchema.extend({
    kind: z.literal("installments"),
    installments: z
      .array(installmentItemSchema)
      .min(
        MIN_INSTALLMENT_COUNT,
        "O parcelamento deve ter pelo menos 2 parcelas"
      )
      .max(
        MAX_INSTALLMENT_COUNT,
        "O parcelamento deve ter no máximo 24 parcelas"
      )
      .superRefine((installments, ctx) => {
        const numbers = new Set(installments.map((item) => item.number))

        if (numbers.size !== installments.length) {
          ctx.addIssue({
            code: "custom",
            message: "As parcelas não podem ter números repetidos",
          })
          return
        }

        for (let number = 1; number <= installments.length; number += 1) {
          if (!numbers.has(number)) {
            ctx.addIssue({
              code: "custom",
              message:
                "A numeração das parcelas deve ser sequencial a partir de 1",
            })
            return
          }
        }
      }),
  }),
])

export const deleteCustomerPaymentSchema = z.object({
  id: z.uuid("Pagamento inválido"),
})

export type CreateCustomerPaymentInput = z.input<
  typeof createCustomerPaymentSchema
>
export type CreateCustomerPaymentData = z.output<
  typeof createCustomerPaymentSchema
>

export type DeleteCustomerPaymentInput = z.input<
  typeof deleteCustomerPaymentSchema
>
