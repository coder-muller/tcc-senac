import { z } from "zod"

import type { Transaction } from "@/lib/db/schema"
import { LIST_PAGE_SIZE } from "@/lib/list-page"
import { PAYMENT_METHOD_VALUES } from "@/lib/finances/payment-method"
import { parseBRLAmount, parseDateValue } from "@/lib/formatters"

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/

const dateOnlySchema = z
  .string()
  .regex(dateOnlyPattern, "Data inválida")
  .refine((value) => parseDateValue(value) !== null, "Data inválida")

const transactionPeriodSchema = z
  .object({
    from: dateOnlySchema,
    to: dateOnlySchema,
  })
  .refine(({ from, to }) => from <= to, {
    message: "Intervalo inválido",
    path: ["to"],
  })

export const transactionTypeSchema = z.enum(
  ["INCOME", "EXPENSE"],
  "Tipo inválido"
)

export const paymentMethodSchema = z.enum(
  PAYMENT_METHOD_VALUES,
  "Método de pagamento inválido"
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

export const optionalPaymentMethodSchema = z.preprocess(
  emptyToNull,
  paymentMethodSchema.nullable()
)

export const transactionFormSchema = z.object({
  type: transactionTypeSchema,
  description: z
    .string()
    .trim()
    .min(1, "Informe a descrição")
    .max(200, "A descrição deve ter no máximo 200 caracteres"),
  occurredOn: dateOnlySchema,
  amount: amountSchema,
  categoryId: optionalCategoryIdSchema,
  paymentMethod: optionalPaymentMethodSchema,
})

export const transactionIdSchema = z.object({
  id: z.uuid("Transação inválida"),
})

export const DELETE_TRANSACTIONS_MAX = 100

export const deleteTransactionsSchema = z.object({
  ids: z
    .array(z.uuid("Transação inválida"))
    .min(1, "Selecione ao menos uma transação")
    .max(
      DELETE_TRANSACTIONS_MAX,
      `Exclua no máximo ${DELETE_TRANSACTIONS_MAX} transações por vez`
    ),
})

export const createTransactionSchema = transactionFormSchema
export const updateTransactionSchema = transactionIdSchema.merge(
  transactionFormSchema
)

export const transactionSortSchema = z.enum(
  ["DATE", "AMOUNT"],
  "Ordenação inválida"
)

export const getTransactionsSchema = z
  .object({
    search: z
      .string()
      .trim()
      .max(128, "A busca deve ter no máximo 128 caracteres")
      .optional()
      .transform((value) => value || undefined),
    type: transactionTypeSchema.optional(),
    categoryIds: z
      .array(z.uuid("Categoria inválida").nullable())
      .min(1, "Informe ao menos uma categoria")
      .max(200, "Selecione no máximo 200 categorias")
      .optional(),
    sort: transactionSortSchema.default("DATE"),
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
      .default(LIST_PAGE_SIZE),
    from: dateOnlySchema,
    to: dateOnlySchema,
  })
  .refine(({ from, to }) => from <= to, {
    message: "Intervalo inválido",
    path: ["to"],
  })

export const getTransactionMonthSummarySchema = transactionPeriodSchema

export type TransactionSort = z.output<typeof transactionSortSchema>

export type TransactionFormInput = z.input<typeof transactionFormSchema>
export type TransactionFormData = z.output<typeof transactionFormSchema>

export type CreateTransactionInput = z.input<typeof createTransactionSchema>
export type CreateTransactionData = z.output<typeof createTransactionSchema>

export type UpdateTransactionInput = z.input<typeof updateTransactionSchema>
export type UpdateTransactionData = z.output<typeof updateTransactionSchema>

export type DeleteTransactionsInput = z.input<typeof deleteTransactionsSchema>

export type GetTransactionsInput = z.input<typeof getTransactionsSchema>
export type GetTransactionsData = z.output<typeof getTransactionsSchema>

export type GetTransactionPeriodSummaryInput = z.input<
  typeof getTransactionMonthSummarySchema
>
export type GetTransactionPeriodSummaryData = z.output<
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

export type TransactionPeriodSummary = {
  income: string
  expense: string
  balance: string
}

export type TransactionMonthSummary = TransactionPeriodSummary

export type PaginatedResult<T> = {
  data: T[]
  total: number
}
