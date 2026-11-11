import { z } from "zod"

import { LIST_PAGE_SIZE } from "@/lib/list-page"
import type { Category } from "@/lib/db/schema"

export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "O nome deve ter no mínimo 2 caracteres")
    .max(128, "O nome deve ter no máximo 128 caracteres"),
})

export const categoryIdSchema = z.object({
  id: z.uuid("Categoria inválida"),
})

export const createCategorySchema = categoryFormSchema
export const updateCategorySchema = categoryIdSchema.merge(categoryFormSchema)
export const setDefaultCategorySchema = categoryIdSchema

export const getCategoriesSchema = z.object({
  search: z
    .string()
    .trim()
    .max(128, "A busca deve ter no máximo 128 caracteres")
    .optional()
    .transform((value) => value || undefined),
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

export type CategoryFormInput = z.input<typeof categoryFormSchema>
export type CategoryFormData = z.output<typeof categoryFormSchema>

export type CreateCategoryInput = z.input<typeof createCategorySchema>
export type CreateCategoryData = z.output<typeof createCategorySchema>

export type UpdateCategoryInput = z.input<typeof updateCategorySchema>
export type UpdateCategoryData = z.output<typeof updateCategorySchema>

export type GetCategoriesInput = z.input<typeof getCategoriesSchema>
export type GetCategoriesData = z.output<typeof getCategoriesSchema>

export type CategoryListItem = Category & {
  hasTransactions: boolean
  transactionCount: number
}

export type CategoryPermissions = {
  canRead: boolean
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
}

export type PaginatedResult<T> = {
  data: T[]
  total: number
}

/** A page of the infinite list: `nextPageFromTotal` reads `page`/`limit`. */
export type CategoriesPage = PaginatedResult<CategoryListItem> & {
  page: number
  limit: number
}

export const DEFAULT_CATEGORY_NAMES = [
  "Faturamento",
  "Aluguel",
  "Produtos",
  "Salários",
  "Contas",
  "Impostos",
  "Marketing",
  "Manutenção",
  "Limpeza",
] as const

export const DEFAULT_CATEGORY_NAME = "Faturamento"
