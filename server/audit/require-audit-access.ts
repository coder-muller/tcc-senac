import { roleCan } from "@/lib/auth/role-can"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"

export async function requireAuditAccess(deniedMessage: string) {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return context
  }

  if (!roleCan(context.data.member.role, { audit: ["read"] })) {
    return { error: deniedMessage }
  }

  return context
}
