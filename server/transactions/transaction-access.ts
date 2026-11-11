import { roleCan } from "@/lib/auth/role-can"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"

type TransactionPermission = "create" | "read" | "update" | "delete"

export async function requireTransactionAccess(
  permission: TransactionPermission,
  deniedMessage: string
) {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return context
  }

  if (!roleCan(context.data.member.role, { transaction: [permission] })) {
    return { error: deniedMessage }
  }

  return context
}
