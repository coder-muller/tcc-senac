import { z } from "zod"

import { LIST_PAGE_SIZE } from "@/lib/list-page"
import {
  MAX_STORAGE_LIMIT_BYTES,
  MIN_STORAGE_LIMIT_BYTES,
} from "@/lib/storage/storage-limit"

export const getAdminListSchema = z.object({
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
    .max(LIST_PAGE_SIZE, `O limite deve ser no máximo ${LIST_PAGE_SIZE}`)
    .default(LIST_PAGE_SIZE),
})

export const getAdminUsersSchema = getAdminListSchema.extend({
  verification: z.enum(["all", "unverified"]).default("all"),
})

export const adminUserIdSchema = z.object({
  userId: z.string().min(1, "Usuário inválido"),
})

export const adminOrganizationIdSchema = z.object({
  organizationId: z.string().min(1, "Empresa inválida"),
})

export const updateAdminStorageLimitSchema = adminOrganizationIdSchema.extend({
  limitBytes: z.coerce
    .number()
    .int("O limite deve ser um número inteiro")
    .min(MIN_STORAGE_LIMIT_BYTES, "O limite deve ser de pelo menos 0,1 GB")
    .max(MAX_STORAGE_LIMIT_BYTES, "O limite deve ser de no máximo 1024 GB"),
})

export type GetAdminListInput = z.input<typeof getAdminListSchema>
export type GetAdminListData = z.output<typeof getAdminListSchema>
export type GetAdminUsersInput = z.input<typeof getAdminUsersSchema>
export type GetAdminUsersData = z.output<typeof getAdminUsersSchema>
export type AdminUserIdInput = z.input<typeof adminUserIdSchema>
export type AdminOrganizationIdInput = z.input<typeof adminOrganizationIdSchema>
export type UpdateAdminStorageLimitInput = z.input<
  typeof updateAdminStorageLimitSchema
>

export type AdminUserListItem = {
  id: string
  name: string
  email: string
  image: string | null
  role: string | null
  banned: boolean
  createdAt: Date
  verifiedAt: Date | null
  trialEndsAt: Date | null
}

export type AdminOrganizationListItem = {
  id: string
  name: string
  slug: string
  logo: string | null
  memberCount: number
  usedBytes: number
  storageLimitBytes: number
  createdAt: Date
}

export type PaginatedAdminResult<T> = {
  data: T[]
  total: number
  viewerId: string
}
