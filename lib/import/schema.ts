import { z } from "zod"

import { PAYMENT_METHOD_VALUES } from "@/lib/finances/payment-method"

import { MAX_IMPORT_ROWS, MAX_IMPORT_ROWS_MESSAGE } from "./constants"

const durationPattern = /^\d{2}:\d{2}$/

export const importPaymentSchema = z.object({
  value: z.number("Valor inválido").finite("Valor inválido"),
  date: z.string(),
  paymentMethod: z.enum(PAYMENT_METHOD_VALUES, "Método de pagamento inválido"),
})

export const importCustomerEventSchema = z.object({
  description: z.string().nullable(),
  date: z.string(),
  time: z.string(),
  duration: z.string().regex(durationPattern, "Duração inválida"),
  canceledAt: z.string().nullable(),
  transaction: importPaymentSchema.optional(),
})

export const importStandaloneEventSchema = importCustomerEventSchema.extend({
  name: z.string(),
})

export const importCustomerSchema = z.object({
  name: z.string(),
  document: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  notes: z.string().nullable(),
  events: z
    .array(importCustomerEventSchema)
    .max(MAX_IMPORT_ROWS, MAX_IMPORT_ROWS_MESSAGE),
})

export const importStandaloneTransactionSchema = z.object({
  description: z.string(),
  nature: z.enum(["INCOME", "EXPENSE"], "Tipo inválido"),
  value: z.number("Valor inválido").finite("Valor inválido"),
  date: z.string(),
  paymentMethod: z.enum(PAYMENT_METHOD_VALUES, "Método de pagamento inválido"),
})

export const importOrganizationFileSchema = z.object({
  customers: z
    .array(importCustomerSchema)
    .max(MAX_IMPORT_ROWS, MAX_IMPORT_ROWS_MESSAGE),
  events: z
    .array(importStandaloneEventSchema)
    .max(MAX_IMPORT_ROWS, MAX_IMPORT_ROWS_MESSAGE),
  transactions: z
    .array(importStandaloneTransactionSchema)
    .max(MAX_IMPORT_ROWS, MAX_IMPORT_ROWS_MESSAGE),
})

export type ImportOrganizationFile = z.infer<
  typeof importOrganizationFileSchema
>
export type ImportCustomerEvent = z.infer<typeof importCustomerEventSchema>
export type ImportStandaloneEvent = z.infer<typeof importStandaloneEventSchema>
