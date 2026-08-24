import { z } from "zod"

import type { PaymentMethod } from "@/lib/db/schema"
import { parseDateValue } from "@/lib/formatters"
import { paymentMethodSchema } from "@/server/transactions/transaction-schema"

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/

export const eventPaymentFormSchema = z.object({
  occurredOn: z
    .string()
    .regex(dateOnlyPattern, "Data inválida")
    .refine((value) => parseDateValue(value) !== null, "Data inválida"),
  amount: z.string().trim().min(1, "Informe o valor"),
  paymentMethod: paymentMethodSchema.nullable(),
})

export type EventPaymentFormValues = {
  occurredOn: string
  amount: string
  paymentMethod: PaymentMethod | null
}

export type EventPaymentFormInput = z.input<typeof eventPaymentFormSchema>
export type EventPaymentFormData = z.output<typeof eventPaymentFormSchema>
