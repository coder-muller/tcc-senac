"use server"

import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { requireApiSession } from "@/lib/auth/session"

export async function rejectInvitation(input: {
  invitationId: string
}): Promise<{ data: { invitationId: string } } | { error: string }> {
  if (!input.invitationId) {
    return { error: "Convite inválido" }
  }

  const session = await requireApiSession()

  if ("error" in session) {
    return session
  }

  const requestHeaders = await headers()

  try {
    await auth.api.rejectInvitation({
      body: { invitationId: input.invitationId },
      headers: requestHeaders,
    })

    return { data: { invitationId: input.invitationId } }
  } catch {
    return { error: "Não foi possível recusar o convite" }
  }
}
