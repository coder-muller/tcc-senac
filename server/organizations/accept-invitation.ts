"use server"

import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { getSession } from "@/lib/auth/session"

export async function acceptInvitation(input: {
  invitationId: string
  setActive?: boolean
}): Promise<{ data: { organizationId: string } } | { error: string }> {
  const session = await getSession()

  if (!session) {
    return { error: "Não autorizado" }
  }

  const requestHeaders = await headers()
  const setActive = input.setActive ?? true

  try {
    const result = await auth.api.acceptInvitation({
      body: { invitationId: input.invitationId },
      headers: requestHeaders,
    })

    if (!result) {
      return { error: "Convite não encontrado ou expirado" }
    }

    const organizationId = result.invitation.organizationId

    if (setActive) {
      try {
        await auth.api.setActiveOrganization({
          body: { organizationId },
          headers: requestHeaders,
        })
      } catch {
        // Membership exists; protected layout repairs activeOrganizationId on refresh.
      }
    }

    return { data: { organizationId } }
  } catch {
    return { error: "Não foi possível aceitar o convite" }
  }
}
