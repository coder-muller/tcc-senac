import { roleCan } from "@/lib/auth/role-can"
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

  if (!roleCan(context.data.member.role, { event: [permission] })) {
    return { error: deniedMessage }
  }

  return context
}
