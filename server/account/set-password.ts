"use server"

import { headers } from "next/headers"

import {
  setPasswordSchema,
  type SetPasswordInput,
} from "@/lib/auth/credential-schemas"
import { authErrorMessage } from "@/lib/auth/error-messages"
import { auth } from "@/lib/auth/server"
import { requireOwnFreshApiSession } from "@/lib/auth/session"

export async function setPassword(
  input: SetPasswordInput
): Promise<{ data: { success: true } } | { error: string }> {
  const parsed = setPasswordSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireOwnFreshApiSession(
    "Por segurança, entre novamente antes de criar uma senha"
  )

  if ("error" in session) {
    return { error: session.error }
  }

  try {
    await auth.api.setPassword({
      headers: await headers(),
      body: { newPassword: parsed.data.newPassword },
    })

    return { data: { success: true } }
  } catch (error) {
    return {
      error: authErrorMessage(
        error as { code?: string; status?: number },
        "Não foi possível criar a senha"
      ),
    }
  }
}
