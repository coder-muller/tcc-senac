"use server"

import { roleCan } from "@/lib/auth/role-can"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"
import { isWaitingEnabled } from "@/server/organizations/is-waiting-enabled"

import type { EventPermissions } from "./event-schema"

export async function getEventPermissions(): Promise<
  { data: EventPermissions } | { error: string }
> {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const { member, organizationId } = context.data
  const waitingEnabled = await isWaitingEnabled(organizationId)

  return {
    data: {
      canCreate: roleCan(member.role, { event: ["create"] }),
      canUpdate: roleCan(member.role, { event: ["update"] }),
      canDelete: roleCan(member.role, { event: ["delete"] }),
      waitingEnabled,
    },
  }
}
