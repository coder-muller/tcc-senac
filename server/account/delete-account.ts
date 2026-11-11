"use server"

import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { requireOwnFreshApiSession } from "@/lib/auth/session"

export async function deleteAccount(): Promise<
  { data: { success: boolean } } | { error: string }
> {
  const session = await requireOwnFreshApiSession()

  if ("error" in session) {
    return { error: session.error }
  }

  try {
    await auth.api.deleteUser({
      headers: await headers(),
      body: { callbackURL: "/sign-in" },
    })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível deletar a conta" }
  }
}
