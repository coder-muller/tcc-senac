"use server"

import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { requireFreshApiSession } from "@/lib/auth/session"

import { getActiveMemberContext } from "./get-active-member"

export async function deleteOrganization(): Promise<
  { data: { organizationId: string } } | { error: string }
> {
  const session = await requireFreshApiSession(
    "Por segurança, saia e entre novamente antes de excluir a organização"
  )

  if ("error" in session) {
    return { error: session.error }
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
      permissions: { organization: ["delete"] },
    },
  })

  if (!hasPermission.success) {
    return { error: "Você não tem permissão para excluir a organização" }
  }

  try {
    await auth.api.deleteOrganization({
      body: { organizationId: context.data.organizationId },
      headers: requestHeaders,
    })

    return { data: { organizationId: context.data.organizationId } }
  } catch {
    return { error: "Não foi possível excluir a organização" }
  }
}
