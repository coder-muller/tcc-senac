"use server"

import { headers } from "next/headers"

import {
  changeEmailSchema,
  type ChangeEmailInput,
} from "@/lib/auth/credential-schemas"
import { authErrorMessage } from "@/lib/auth/error-messages"
import { auth } from "@/lib/auth/server"
import { requireOwnFreshApiSession } from "@/lib/auth/session"

export async function changeEmail(
  input: ChangeEmailInput
): Promise<{ data: { email: string } } | { error: string }> {
  const parsed = changeEmailSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireOwnFreshApiSession(
    "Por segurança, entre novamente antes de alterar o email"
  )

  if ("error" in session) {
    return { error: session.error }
  }

  try {
    await auth.api.changeEmailEmailOTP({
      headers: await headers(),
      body: { newEmail: parsed.data.newEmail, otp: parsed.data.otp },
    })

    return { data: { email: parsed.data.newEmail } }
  } catch (error) {
    return {
      error: authErrorMessage(
        error as { code?: string; status?: number },
        "Não foi possível alterar o email"
      ),
    }
  }
}
