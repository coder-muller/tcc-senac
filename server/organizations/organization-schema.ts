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
  organizationId: z.string().trim().min(1, "Organização inválida"),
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

export type OrganizationPermissions = {
  currentMemberId: string
  currentRole: string
  canUpdateOrg: boolean
  canDeleteOrg: boolean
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
