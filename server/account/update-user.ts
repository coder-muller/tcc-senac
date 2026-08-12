"use server"

import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { requireApiSession } from "@/lib/auth/session"

import { updateUserSchema, type UpdateUserInput } from "./account-schema"

export async function updateUser(
  input: UpdateUserInput
): Promise<{ data: { name: string } } | { error: string }> {
  const parsed = updateUserSchema.safeParse(input)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const session = await requireApiSession()

  if ("error" in session) {
    return { error: session.error }
  }

  try {
    await auth.api.updateUser({
      headers: await headers(),
      body: { name: parsed.data.name },
    })

    return { data: { name: parsed.data.name } }
  } catch {
    return { error: "Não foi possível atualizar as informações do usuário" }
  }
}
