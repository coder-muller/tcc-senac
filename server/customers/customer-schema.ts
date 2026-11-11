import { LIST_PAGE_SIZE } from "@/lib/list-page"
import { z } from "zod"

import type { Customer } from "@/lib/db/schema"
import {
  normalizeDocument,
  validateDocument,
  validatePhone,
} from "@/lib/validators/user-data"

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

const digitsOrNull = (value: unknown) => {
  const normalized = emptyToNull(value)
  if (normalized === null) return null
  if (typeof normalized === "string") return normalized.replace(/\D/g, "")
  return normalized
}

const documentOrNull = (value: unknown) => {
  const normalized = emptyToNull(value)
  if (normalized === null) return null
  if (typeof normalized === "string") return normalizeDocument(normalized)
  return normalized
}

const optionalEmailSchema = z.preprocess(
  emptyToNull,
  z.email("E-mail inválido").trim().toLowerCase().nullable()
)

const optionalPhoneSchema = z.preprocess(
  digitsOrNull,
  z
    .string()
    .refine((value) => validatePhone(value), "Telefone inválido")
    .nullable()
)

const optionalDocumentSchema = z.preprocess(
  documentOrNull,
  z
    .string()
    .refine((value) => validateDocument(value), "CPF/CNPJ inválido")
    .nullable()
)

const optionalNotesSchema = z.preprocess(
  emptyToNull,
  z
    .string()
    .trim()
    .max(500, "As observações devem ter no máximo 500 caracteres")
    .nullable()
)

export const customerFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "O nome deve ter no mínimo 2 caracteres")
    .max(128, "O nome deve ter no máximo 128 caracteres"),
  email: optionalEmailSchema,
  phone: optionalPhoneSchema,
  document: optionalDocumentSchema,
  notes: optionalNotesSchema,
})

export const customerIdSchema = z.object({
  id: z.uuid("Cliente inválido"),
})

export const createCustomerSchema = customerFormSchema
export const updateCustomerSchema = customerIdSchema.merge(customerFormSchema)

export const customerInstallmentFilters = ["all", "open", "overdue"] as const
export type CustomerInstallmentFilter =
  (typeof customerInstallmentFilters)[number]

export const customerSorts = ["name", "created"] as const
export type CustomerSort = (typeof customerSorts)[number]

export const DELETE_CUSTOMERS_MAX = 100

export const deleteCustomersSchema = z.object({
  ids: z
    .array(z.uuid("Cliente inválido"))
    .min(1, "Selecione ao menos um cliente")
    .max(
      DELETE_CUSTOMERS_MAX,
      `Exclua no máximo ${DELETE_CUSTOMERS_MAX} clientes por vez`
    ),
})

export const getCustomersSchema = z.object({
  search: z
    .string()
    .trim()
    .max(128, "A busca deve ter no máximo 128 caracteres")
    .optional()
    .transform((value) => value || undefined),
  status: z.enum(customerInstallmentFilters).default("all"),
  sort: z.enum(customerSorts).default("name"),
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
})

export type CustomerFormInput = z.input<typeof customerFormSchema>
export type CustomerFormData = z.output<typeof customerFormSchema>

export type CreateCustomerInput = z.input<typeof createCustomerSchema>
export type CreateCustomerData = z.output<typeof createCustomerSchema>

export type UpdateCustomerInput = z.input<typeof updateCustomerSchema>
export type UpdateCustomerData = z.output<typeof updateCustomerSchema>

export type DeleteCustomersInput = z.input<typeof deleteCustomersSchema>

export type GetCustomersInput = z.input<typeof getCustomersSchema>
export type GetCustomersData = z.output<typeof getCustomersSchema>

export type CustomerListItem = Customer & {
  hasDocuments: boolean
  hasOpenInstallments: boolean
  hasOverdueInstallments: boolean
}

export type CustomerPermissions = {
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
}

export type PaginatedResult<T> = {
  data: T[]
  total: number
}
