"use server"

import { headers } from "next/headers"

import {
  requestEmailChangeSchema,
  type RequestEmailChangeInput,
} from "@/lib/auth/credential-schemas"
import { auth } from "@/lib/auth/server"
import { requireOwnFreshApiSession } from "@/lib/auth/session"

export async function requestEmailChange(
  input: RequestEmailChangeInput
): Promise<{ data: { success: true } } | { error: string }> {
  const parsed = requestEmailChangeSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireOwnFreshApiSession(
    "Por segurança, entre novamente antes de alterar o email"
  )

  if ("error" in session) {
    return { error: session.error }
  }

  if (parsed.data.newEmail === session.user.email.toLowerCase()) {
    return { error: "Este já é o seu email" }
  }

  try {
    // When the address belongs to another user the plugin answers success
    // without sending anything, so existence is not revealed here.
    await auth.api.requestEmailChangeEmailOTP({
      headers: await headers(),
      body: { newEmail: parsed.data.newEmail },
    })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível enviar o código para este email" }
  }
}
