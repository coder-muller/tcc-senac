"use server"

import { roleCan } from "@/lib/auth/role-can"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"
import { isOdontogramEnabled } from "@/server/organizations/is-odontogram-enabled"

import type { CustomerPermissions } from "./customer-schema"

export async function getCustomerPermissions(): Promise<
  { data: CustomerPermissions } | { error: string }
> {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const { member, organizationId } = context.data
  const odontogramEnabled = await isOdontogramEnabled(organizationId)

  return {
    data: {
      canCreate: roleCan(member.role, { customer: ["create"] }),
      canUpdate: roleCan(member.role, { customer: ["update"] }),
      canDelete: roleCan(member.role, { customer: ["delete"] }),
      odontogramEnabled,
    },
  }
}
