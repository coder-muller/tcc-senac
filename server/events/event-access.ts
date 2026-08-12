import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"

type EventPermission = "create" | "read" | "update" | "delete"

export async function requireEventAccess(
  permission: EventPermission,
  deniedMessage: string
) {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return context
  }

  const hasPermission = await auth.api.hasPermission({
    headers: await headers(),
    body: {
      organizationId: context.data.organizationId,
      permissions: { event: [permission] },
    },
  })

  if (!hasPermission.success) {
    return { error: deniedMessage }
  }

  return context
}
