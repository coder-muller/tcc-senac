"use server"

import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { requireApiSession } from "@/lib/auth/session"

export async function revokeOtherSessions(): Promise<
  { data: { success: boolean } } | { error: string }
> {
  const session = await requireApiSession()

  if ("error" in session) {
    return { error: session.error }
  }

  try {
    await auth.api.revokeOtherSessions({
      headers: await headers(),
    })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível encerrar as outras sessões" }
  }
}
