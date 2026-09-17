import { z } from "zod"

import { parseDateValue } from "@/lib/formatters"
import { customerPaymentFilters, customerPaymentSorts } from "@/lib/payments"

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/

const dateOnlySchema = z
  .string()
  .regex(dateOnlyPattern, "Data inválida")
  .refine((value) => parseDateValue(value) !== null, "Data inválida")

const searchSchema = z
  .string()
  .trim()
  .max(128, "A busca deve ter no máximo 128 caracteres")
  .optional()
  .transform((value) => value || undefined)

export const CUSTOMER_PAYMENTS_PAGE_SIZE = 20

export const getCustomerPaymentsSchema = z.object({
  customerId: z.uuid("Cliente inválido"),
  today: dateOnlySchema,
  status: z.enum(customerPaymentFilters, "Status inválido").default("all"),
  sort: z.enum(customerPaymentSorts, "Ordenação inválida").default("status"),
  search: searchSchema,
  page: z.coerce
    .number()
    .int("A página deve ser um número inteiro")
    .min(1, "A página deve ser maior que 0")
    .default(1),
  limit: z.coerce
    .number()
    .int("O limite deve ser um número inteiro")
    .min(1, "O limite deve ser maior que 0")
    .max(100, "O limite deve ser no máximo 100")
    .default(CUSTOMER_PAYMENTS_PAGE_SIZE),
})

export const getCustomerPaymentTotalsSchema = z.object({
  customerId: z.uuid("Cliente inválido"),
  today: dateOnlySchema,
  search: searchSchema,
})

export type GetCustomerPaymentsInput = z.input<typeof getCustomerPaymentsSchema>
export type GetCustomerPaymentTotalsInput = z.input<
  typeof getCustomerPaymentTotalsSchema
>
