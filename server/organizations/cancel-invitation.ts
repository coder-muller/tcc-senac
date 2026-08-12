"use server"

import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"

import { getActiveMemberContext } from "./get-active-member"

export async function cancelInvitation(input: {
  invitationId: string
}): Promise<{ data: { invitationId: string } } | { error: string }> {
  if (!input.invitationId) {
    return { error: "Convite inválido" }
  }

  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const requestHeaders = await headers()

  const hasPermission = await auth.api.hasPermission({
    headers: requestHeaders,
    body: {
      organizationId: context.data.organizationId,
      permissions: { invitation: ["cancel"] },
    },
  })

  if (!hasPermission.success) {
    return { error: "Você não tem permissão para cancelar convites" }
  }

  try {
    await auth.api.cancelInvitation({
      body: { invitationId: input.invitationId },
      headers: requestHeaders,
    })

    return { data: { invitationId: input.invitationId } }
  } catch {
    return { error: "Não foi possível cancelar o convite" }
  }
}
