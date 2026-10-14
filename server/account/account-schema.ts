import { z } from "zod"

function normalizeWhitespace(value: unknown): unknown {
  if (typeof value !== "string") {
    return value
  }

  return value.trim().replace(/\s+/g, " ")
}

export const updateUserSchema = z.object({
  name: z.preprocess(
    normalizeWhitespace,
    z
      .string()
      .min(6, "O nome deve ter pelo menos 6 caracteres")
      .max(64, "O nome deve ter no máximo 64 caracteres")
  ),
})

export const revokeSessionSchema = z.object({
  token: z.string().min(1, "Sessão inválida"),
})

export const unlinkAccountSchema = z.object({
  providerId: z.enum(["google", "github"], "Método de login inválido"),
})

export type UnlinkAccountInput = z.input<typeof unlinkAccountSchema>
export type UpdateUserInput = z.input<typeof updateUserSchema>
export type RevokeSessionInput = z.input<typeof revokeSessionSchema>

export type AccountSession = {
  token: string
  createdAt: Date
  updatedAt: Date
  expiresAt: Date
  ipAddress: string | null
  userAgent: string | null
  isCurrent: boolean
}

export type LinkedAccount = {
  id: string
  providerId: string
  createdAt: Date
}
