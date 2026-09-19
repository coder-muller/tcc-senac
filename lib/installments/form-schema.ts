import { z } from "zod"

import type { PaymentMethod } from "@/lib/db/schema"
import { parseDateValue } from "@/lib/formatters"
import { paymentMethodSchema } from "@/server/transactions/transaction-schema"

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/

const dateField = z
  .string()
  .regex(dateOnlyPattern, "Data inválida")
  .refine((value) => parseDateValue(value) !== null, "Data inválida")

export const installmentPayFormSchema = z.object({
  occurredOn: dateField,
  amount: z.string().trim().min(1, "Informe o valor"),
  paymentMethod: paymentMethodSchema.nullable(),
})

export const installmentPayManyFormSchema = z.object({
  occurredOn: dateField,
  paymentMethod: paymentMethodSchema.nullable(),
})

export const installmentEditFormSchema = z.object({
  dueDate: dateField,
  amount: z.string().trim().min(1, "Informe o valor"),
})

export type InstallmentPayFormValues = {
  occurredOn: string
  amount: string
  paymentMethod: PaymentMethod | null
}

export type InstallmentPayManyFormValues = {
  occurredOn: string
  paymentMethod: PaymentMethod | null
}

export type InstallmentEditFormValues = {
  dueDate: string
  amount: string
}
