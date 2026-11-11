import { LIST_PAGE_SIZE } from "@/lib/list-page"
import { z } from "zod"

export const organizationRoleValues = ["admin", "member"] as const

export const createOrganizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "O nome deve ter pelo menos 2 caracteres")
    .max(60, "O nome deve ter no máximo 60 caracteres"),
})

export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>

export type OrganizationSummary = {
  id: string
  name: string
  slug: string
  logo: string | null
}

export const updateOrganizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "O nome deve ter pelo menos 2 caracteres")
    .max(60, "O nome deve ter no máximo 60 caracteres"),
  logo: z
    .string()
    .trim()
    .optional()
    .refine(
      (value) => (value ? z.url().safeParse(value).success : true),
      "URL inválida"
    ),
})

export type UpdateOrganizationInput = z.infer<typeof updateOrganizationSchema>

export const deleteOrganizationSchema = z.object({
  organizationId: z.string().trim().min(1, "Empresa inválida"),
  confirmation: z.string().trim().min(1, "Confirmação obrigatória"),
})

export type DeleteOrganizationInput = z.infer<typeof deleteOrganizationSchema>

export type OrganizationDetails = {
  id: string
  name: string
  slug: string
  logo: string | null
  createdAt: Date
}

export const updateOrganizationSettingsSchema = z
  .object({
    waitingEnabled: z.boolean().optional(),
    anamnesisEnabled: z.boolean().optional(),
    sessionsEnabled: z.boolean().optional(),
    confirmationsEnabled: z.boolean().optional(),
    eventOverlapAllowed: z.boolean().optional(),
  })
  .refine(
    (value) =>
      value.waitingEnabled !== undefined ||
      value.anamnesisEnabled !== undefined ||
      value.sessionsEnabled !== undefined ||
      value.confirmationsEnabled !== undefined ||
      value.eventOverlapAllowed !== undefined,
    { message: "Nenhuma configuração informada" }
  )

export type UpdateOrganizationSettingsInput = z.infer<
  typeof updateOrganizationSettingsSchema
>

export type OrganizationSettingsDetails = {
  waitingEnabled: boolean
  anamnesisEnabled: boolean
  sessionsEnabled: boolean
  confirmationsEnabled: boolean
  eventOverlapAllowed: boolean
}

export type OrganizationPermissions = {
  currentMemberId: string
  currentRole: string
  canUpdateOrg: boolean
  canDeleteOrg: boolean
  canManageStorage: boolean
  canInvite: boolean
  canUpdateRole: boolean
  canRemoveMember: boolean
}

export type PendingInvitation = {
  id: string
  role: string | null
  expiresAt: Date
  organizationName: string
  organizationLogo: string | null
  inviterName: string
}

export const pendingInvitationCursorSchema = z.object({
  createdAt: z.coerce
    .date("Data inválida")
    .refine((value) => !Number.isNaN(value.getTime()), "Data inválida"),
  id: z.string().trim().min(1, "Convite inválido"),
})

export type PendingInvitationCursor = z.infer<
  typeof pendingInvitationCursorSchema
>

export const getPendingInvitationsSchema = z.object({
  cursor: pendingInvitationCursorSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(LIST_PAGE_SIZE),
})

export type GetPendingInvitationsInput = z.input<
  typeof getPendingInvitationsSchema
>

const paginatedListSchema = z.object({
  search: z.string().trim().max(128).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(LIST_PAGE_SIZE),
})

export const memberRoleFilters = ["owner", "admin", "member"] as const
export type MemberRoleFilter = (typeof memberRoleFilters)[number]
export const memberSorts = ["name", "joined"] as const
export type MemberSort = (typeof memberSorts)[number]

export const getMembersSchema = z.object({
  search: z
    .string()
    .trim()
    .max(128)
    .optional()
    .transform((v) => v || undefined),
  roles: z
    .array(z.enum(memberRoleFilters))
    .max(3)
    .default([...memberRoleFilters]),
  sort: z.enum(memberSorts).default("name"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(LIST_PAGE_SIZE),
})
export type GetMembersInput = z.input<typeof getMembersSchema>

export const getInvitationsSchema = paginatedListSchema
export type GetInvitationsInput = z.input<typeof getInvitationsSchema>

export const inviteMemberSchema = z.object({
  email: z.email("E-mail inválido"),
  role: z.enum(organizationRoleValues, "Papel inválido"),
})

export type InviteMemberInput = z.infer<typeof inviteMemberSchema>

export const updateMemberRoleSchema = z.object({
  memberId: z.string().min(1, "Membro inválido"),
  role: z.enum(organizationRoleValues, "Papel inválido"),
})

export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>

export type OrganizationMember = {
  id: string
  role: string
  createdAt: Date
  user: {
    id: string
    name: string
    email: string
    image: string | null
  }
}

export type OrganizationInvitation = {
  id: string
  email: string
  role: string | null
  expiresAt: Date
  inviterName: string
}

export type PaginatedResult<T> = {
  data: T[]
  total: number
}

export type PendingInvitationsPage = PaginatedResult<PendingInvitation> & {
  nextCursor: PendingInvitationCursor | null
}
