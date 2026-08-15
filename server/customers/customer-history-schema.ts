import { z } from "zod"

import { parseDateValue, toDateValue } from "@/lib/formatters"

export const CUSTOMER_HISTORY_PAGE_SIZE = 20
export const REMOVED_HISTORY_AUTHOR_NAME = "Membro removido"

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/

export const historyDescriptionSchema = z
  .string()
  .trim()
  .min(1, "Informe o que aconteceu")
  .max(2000, "A descrição deve ter no máximo 2000 caracteres")

export const historyDateOnlySchema = z
  .string()
  .regex(dateOnlyPattern, "Data inválida")
  .refine((value) => parseDateValue(value) !== null, "Data inválida")

export const historyOccurredOnSchema = historyDateOnlySchema.refine((value) => {
  const parsed = parseDateValue(value)
  const today = parseDateValue(toDateValue(new Date()))

  if (!parsed || !today) return false

  return parsed <= today
}, "A data não pode ser no futuro")

export const historyEntryIdSchema = z.object({
  id: z.uuid("Registro inválido"),
  customerId: z.uuid("Cliente inválido"),
})

export const historyWriteSchema = z.object({
  customerId: z.uuid("Cliente inválido"),
  description: historyDescriptionSchema,
  occurredOn: historyOccurredOnSchema,
})

export const createCustomerHistorySchema = historyWriteSchema
export const updateCustomerHistorySchema = historyEntryIdSchema.merge(
  z.object({
    description: historyDescriptionSchema,
    occurredOn: historyOccurredOnSchema,
  })
)

export const deleteCustomerHistorySchema = historyEntryIdSchema

export const customerHistoryCursorSchema = z.object({
  occurredOn: historyDateOnlySchema,
  createdAt: z.coerce
    .date("Data inválida")
    .refine((value) => !Number.isNaN(value.getTime()), "Data inválida"),
  id: z.uuid("Registro inválido"),
})

export const getCustomerHistorySchema = z.object({
  customerId: z.uuid("Cliente inválido"),
  cursor: customerHistoryCursorSchema.optional(),
  limit: z.coerce
    .number()
    .int("O limite deve ser um número inteiro")
    .min(1, "O limite deve ser maior que 0")
    .max(CUSTOMER_HISTORY_PAGE_SIZE, "O limite deve ser no máximo 20")
    .default(CUSTOMER_HISTORY_PAGE_SIZE),
})

export type CustomerHistoryAuthor = {
  id: string | null
  name: string
  image: string | null
}

export type CustomerHistoryEntry = {
  id: string
  customerId: string
  description: string
  occurredOn: string
  createdAt: Date
  updatedAt: Date
  author: CustomerHistoryAuthor
}

export type CustomerHistoryCursor = {
  occurredOn: string
  createdAt: Date
  id: string
}

export type CreateCustomerHistoryInput = z.input<
  typeof createCustomerHistorySchema
>
export type CreateCustomerHistoryData = z.output<
  typeof createCustomerHistorySchema
>

export type UpdateCustomerHistoryInput = z.input<
  typeof updateCustomerHistorySchema
>
export type UpdateCustomerHistoryData = z.output<
  typeof updateCustomerHistorySchema
>

export type DeleteCustomerHistoryInput = z.input<
  typeof deleteCustomerHistorySchema
>
export type DeleteCustomerHistoryData = z.output<
  typeof deleteCustomerHistorySchema
>

export type GetCustomerHistoryInput = z.input<typeof getCustomerHistorySchema>
export type GetCustomerHistoryData = z.output<typeof getCustomerHistorySchema>
