"use server"

import { headers } from "next/headers"

import {
  changePasswordSchema,
  type ChangePasswordInput,
} from "@/lib/auth/credential-schemas"
import { authErrorMessage } from "@/lib/auth/error-messages"
import { auth } from "@/lib/auth/server"
import { requireOwnApiSession } from "@/lib/auth/session"

export async function changePassword(
  input: ChangePasswordInput
): Promise<{ data: { success: true } } | { error: string }> {
  const parsed = changePasswordSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireOwnApiSession()

  if ("error" in session) {
    return { error: session.error }
  }

  try {
    await auth.api.changePassword({
      headers: await headers(),
      body: {
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
        revokeOtherSessions: parsed.data.revokeOtherSessions,
      },
    })

    return { data: { success: true } }
  } catch (error) {
    return {
      error: authErrorMessage(error, "Não foi possível alterar a senha"),
    }
  }
}
