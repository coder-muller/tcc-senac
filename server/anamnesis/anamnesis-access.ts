import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"
import { isAnamnesisEnabled } from "@/server/organizations/is-anamnesis-enabled"

type AnamnesisResource = "anamnesis" | "anamnesisTemplate"

export async function requireAnamnesisAccess(
  resource: AnamnesisResource,
  permission: "read" | "update",
  deniedMessage: string
) {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return context
  }

  const enabled = await isAnamnesisEnabled(context.data.organizationId)

  if (!enabled) {
    return { error: "A anamnese não está ativada nesta organização" }
  }

  const hasPermission = await auth.api.hasPermission({
    headers: await headers(),
    body: {
      organizationId: context.data.organizationId,
      permissions: { [resource]: [permission] },
    },
  })

  if (!hasPermission.success) {
    return { error: deniedMessage }
  }

  return context
}
