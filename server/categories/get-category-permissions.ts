"use server"

import { roleCan } from "@/lib/auth/role-can"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"

import type { CategoryPermissions } from "./category-schema"

export async function getCategoryPermissions(): Promise<
  { data: CategoryPermissions } | { error: string }
> {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const { member } = context.data

  return {
    data: {
      canRead: roleCan(member.role, { category: ["read"] }),
      canCreate: roleCan(member.role, { category: ["create"] }),
      canUpdate: roleCan(member.role, { category: ["update"] }),
      canDelete: roleCan(member.role, { category: ["delete"] }),
    },
  }
}
