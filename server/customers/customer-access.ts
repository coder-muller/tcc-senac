import { roleCan } from "@/lib/auth/role-can"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"

type CustomerPermission = "create" | "read" | "update" | "delete"

export async function requireCustomerAccess(
  permission: CustomerPermission,
  deniedMessage: string
) {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return context
  }

  if (!roleCan(context.data.member.role, { customer: [permission] })) {
    return { error: deniedMessage }
  }

  return context
}
