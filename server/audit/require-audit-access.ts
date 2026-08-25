import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"

export async function requireAuditAccess(deniedMessage: string) {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return context
  }

  const hasPermission = await auth.api.hasPermission({
    headers: await headers(),
    body: {
      organizationId: context.data.organizationId,
      permissions: { audit: ["read"] },
    },
  })

  if (!hasPermission.success) {
    return { error: deniedMessage }
  }

  return context
}
