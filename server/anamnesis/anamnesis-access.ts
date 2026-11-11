import { roleCan } from "@/lib/auth/role-can"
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
    return { error: "A anamnese não está ativada nesta empresa" }
  }

  if (!roleCan(context.data.member.role, { [resource]: [permission] })) {
    return { error: deniedMessage }
  }

  return context
}
