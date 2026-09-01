import { z } from "zod"

import { parseDateValue } from "@/lib/formatters"
import { customerPaymentStatuses } from "@/lib/payments"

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
export const CUSTOMER_PAYMENT_EVENTS_PAGE_SIZE = 10

export const getCustomerPaymentsSchema = z.object({
  customerId: z.uuid("Cliente inválido"),
  today: dateOnlySchema,
  status: z.enum(customerPaymentStatuses, "Status inválido"),
  search: searchSchema,
  cursor: z
    .object({
      sortDate: dateOnlySchema,
      id: z.uuid("Pagamento inválido"),
    })
    .nullable()
    .optional(),
})

export const getCustomerPaymentsByEventSchema = z.object({
  customerId: z.uuid("Cliente inválido"),
  today: dateOnlySchema,
  search: searchSchema,
  cursor: z
    .object({
      start: z.iso.datetime("Data inválida"),
      eventId: z.uuid("Evento inválido"),
    })
    .nullable()
    .optional(),
})

export const getCustomerPaymentTotalsSchema = z.object({
  customerId: z.uuid("Cliente inválido"),
  today: dateOnlySchema,
  search: searchSchema,
})

export type GetCustomerPaymentsInput = z.input<typeof getCustomerPaymentsSchema>
export type GetCustomerPaymentsByEventInput = z.input<
  typeof getCustomerPaymentsByEventSchema
>
export type GetCustomerPaymentTotalsInput = z.input<
  typeof getCustomerPaymentTotalsSchema
>
