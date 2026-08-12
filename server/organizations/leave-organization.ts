"use server"

import { headers } from "next/headers"

import { hasOwnerRole } from "@/lib/auth/role-can"
import { auth } from "@/lib/auth/server"

import { ensureActiveOrganization } from "./ensure-active-organization"
import { getActiveMemberContext } from "./get-active-member"

export async function leaveOrganization(): Promise<
  | {
      data: {
        organizationId: string
        nextOrganizationId: string | null
      }
    }
  | { error: string }
> {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  if (hasOwnerRole(context.data.member.role)) {
    return {
      error:
        "O proprietário não pode sair da organização. Exclua a organização se quiser encerrá-la",
    }
  }

  const requestHeaders = await headers()
  const { userId, organizationId } = context.data

  try {
    await auth.api.leaveOrganization({
      body: { organizationId },
      headers: requestHeaders,
    })
  } catch {
    return { error: "Não foi possível sair da organização" }
  }

  const nextOrganizationId = await ensureActiveOrganization(
    userId,
    requestHeaders
  )

  return { data: { organizationId, nextOrganizationId } }
}
