import { z } from "zod"

import type { Transaction } from "@/lib/db/schema"
import { parseBRLAmount, parseDateValue } from "@/lib/formatters"

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/

export const transactionTypeSchema = z.enum(
  ["INCOME", "EXPENSE"],
  "Tipo inválido"
)

const amountSchema = z.preprocess(
  (value) => (typeof value === "string" ? parseBRLAmount(value) : value),
  z
    .string("Informe o valor")
    .regex(/^\d{1,10}\.\d{2}$/, "Valor inválido")
    .refine((value) => value !== "0.00", "O valor deve ser maior que zero")
)

const emptyToNull = (value: unknown) => {
  if (value === null || value === undefined) {
    return null
  }

  if (typeof value === "string") {
    const trimmed = value.trim()
    return trimmed === "" ? null : trimmed
  }

  return value
}

const optionalCategoryIdSchema = z.preprocess(
  emptyToNull,
  z.uuid("Categoria inválida").nullable()
)

export const transactionFormSchema = z.object({
  type: transactionTypeSchema,
  description: z
    .string()
    .trim()
    .min(1, "Informe a descrição")
    .max(200, "A descrição deve ter no máximo 200 caracteres"),
  occurredOn: z
    .string()
    .regex(dateOnlyPattern, "Data inválida")
    .refine((value) => parseDateValue(value) !== null, "Data inválida"),
  amount: amountSchema,
  categoryId: optionalCategoryIdSchema,
})

export const transactionIdSchema = z.object({
  id: z.uuid("Transação inválida"),
})

export const createTransactionSchema = transactionFormSchema
export const updateTransactionSchema = transactionIdSchema.merge(
  transactionFormSchema
)

export const monthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mês inválido")

export const getTransactionsSchema = z.object({
  search: z
    .string()
    .trim()
    .max(128, "A busca deve ter no máximo 128 caracteres")
    .optional()
    .transform((value) => value || undefined),
  type: transactionTypeSchema.optional(),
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
    .default(10),
})

export const getTransactionMonthSummarySchema = z.object({
  month: monthSchema,
})

export type TransactionFormInput = z.input<typeof transactionFormSchema>
export type TransactionFormData = z.output<typeof transactionFormSchema>

export type CreateTransactionInput = z.input<typeof createTransactionSchema>
export type CreateTransactionData = z.output<typeof createTransactionSchema>

export type UpdateTransactionInput = z.input<typeof updateTransactionSchema>
export type UpdateTransactionData = z.output<typeof updateTransactionSchema>

export type GetTransactionsInput = z.input<typeof getTransactionsSchema>
export type GetTransactionsData = z.output<typeof getTransactionsSchema>

export type GetTransactionMonthSummaryInput = z.input<
  typeof getTransactionMonthSummarySchema
>
export type GetTransactionMonthSummaryData = z.output<
  typeof getTransactionMonthSummarySchema
>

export type TransactionPermissions = {
  canRead: boolean
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
}

export type TransactionListItem = Transaction & {
  categoryName: string | null
}

export type TransactionMonthSummary = {
  income: string
  expense: string
  balance: string
}

export type PaginatedResult<T> = {
  data: T[]
  total: number
}
