import { z } from "zod"

import { parseDateValue } from "@/lib/formatters"
import { paymentMethodSchema } from "@/server/transactions/transaction-schema"

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/

const dateField = z
  .string()
  .regex(dateOnlyPattern, "Data inválida")
  .refine((value) => parseDateValue(value) !== null, "Data inválida")

export const customerPaymentFormSchema = z.object({
  kind: z.enum(["paid", "pending", "installments"], "Tipo inválido"),
  description: z
    .string()
    .trim()
    .min(1, "Informe a descrição")
    .max(200, "A descrição deve ter no máximo 200 caracteres"),
  date: dateField,
  amount: z.string().trim().min(1, "Informe o valor"),
  category: z.object({ id: z.string(), name: z.string() }).nullable(),
  paymentMethod: paymentMethodSchema.nullable(),
})
