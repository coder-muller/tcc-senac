import { roleCan } from "@/lib/auth/role-can"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"

type CategoryPermission = "create" | "read" | "update" | "delete"

export async function requireCategoryAccess(
  permission: CategoryPermission,
  deniedMessage: string
) {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return context
  }

  if (!roleCan(context.data.member.role, { category: [permission] })) {
    return { error: deniedMessage }
  }

  return context
}
