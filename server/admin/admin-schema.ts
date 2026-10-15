import { z } from "zod"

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
    .max(10, "O limite deve ser no máximo 10")
    .default(10),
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

export type GetAdminListInput = z.input<typeof getAdminListSchema>
export type GetAdminListData = z.output<typeof getAdminListSchema>
export type GetAdminUsersInput = z.input<typeof getAdminUsersSchema>
export type GetAdminUsersData = z.output<typeof getAdminUsersSchema>
export type AdminUserIdInput = z.input<typeof adminUserIdSchema>
export type AdminOrganizationIdInput = z.input<typeof adminOrganizationIdSchema>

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
  createdAt: Date
}

export type PaginatedAdminResult<T> = {
  data: T[]
  total: number
  viewerId: string
}
