import { z } from "zod"

import { nameSchema } from "@/lib/auth/credential-schemas"

export const updateUserSchema = z.object({
  name: nameSchema,
})

export const revokeSessionSchema = z.object({
  id: z.string().min(1, "Sessão inválida"),
})

export const unlinkAccountSchema = z.object({
  providerId: z.enum(
    ["google", "github", "credential"],
    "Método de login inválido"
  ),
})

export type UnlinkAccountInput = z.input<typeof unlinkAccountSchema>
export type UpdateUserInput = z.input<typeof updateUserSchema>
export type RevokeSessionInput = z.input<typeof revokeSessionSchema>

export type AccountSession = {
  id: string
  createdAt: Date
  updatedAt: Date
  expiresAt: Date
  ipAddress: string | null
  userAgent: string | null
  current: boolean
}

export type LinkedAccount = {
  id: string
  providerId: string
  createdAt: Date
}
