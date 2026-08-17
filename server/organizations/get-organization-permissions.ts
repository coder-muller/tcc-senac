"use server"

import { roleCan } from "@/lib/auth/role-can"

import { getActiveMemberContext } from "./get-active-member"
import type { OrganizationPermissions } from "./organization-schema"

export async function getOrganizationPermissions(): Promise<
  { data: OrganizationPermissions } | { error: string }
> {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const { member } = context.data

  return {
    data: {
      currentMemberId: member.id,
      currentRole: member.role,
      canUpdateOrg: roleCan(member.role, { organization: ["update"] }),
      canDeleteOrg: roleCan(member.role, { organization: ["delete"] }),
      canManageStorage: roleCan(member.role, { organization: ["update"] }),
      canInvite: roleCan(member.role, { invitation: ["create"] }),
      canUpdateRole: roleCan(member.role, { member: ["update"] }),
      canRemoveMember: roleCan(member.role, { member: ["delete"] }),
    },
  }
}
