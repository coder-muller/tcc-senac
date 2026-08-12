"use server"

import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { requireApiSession } from "@/lib/auth/session"

import { revokeSessionSchema, type RevokeSessionInput } from "./account-schema"

export async function revokeSession(
  input: RevokeSessionInput
): Promise<{ data: { success: boolean } } | { error: string }> {
  const parsed = revokeSessionSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireApiSession()

  if ("error" in session) {
    return { error: session.error }
  }

  if (parsed.data.token === session.session.token) {
    return { error: "Não é possível desconectar a sessão atual" }
  }

  try {
    await auth.api.revokeSession({
      headers: await headers(),
      body: { token: parsed.data.token },
    })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível desconectar a sessão" }
  }
}
