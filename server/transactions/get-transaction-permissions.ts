"use server"

import { roleCan } from "@/lib/auth/role-can"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"

import type { TransactionPermissions } from "./transaction-schema"

export async function getTransactionPermissions(): Promise<
  { data: TransactionPermissions } | { error: string }
> {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const { member } = context.data

  return {
    data: {
      canRead: roleCan(member.role, { transaction: ["read"] }),
      canCreate: roleCan(member.role, { transaction: ["create"] }),
      canUpdate: roleCan(member.role, { transaction: ["update"] }),
      canDelete: roleCan(member.role, { transaction: ["delete"] }),
    },
  }
}
