"use server"

import { roleCan } from "@/lib/auth/role-can"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"
import { isConfirmationsEnabled } from "@/server/organizations/is-confirmations-enabled"
import { isSessionsEnabled } from "@/server/organizations/is-sessions-enabled"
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
  const [waitingEnabled, sessionsEnabled, confirmationsEnabled] =
    await Promise.all([
      isWaitingEnabled(organizationId),
      isSessionsEnabled(organizationId),
      isConfirmationsEnabled(organizationId),
    ])

  return {
    data: {
      canCreate: roleCan(member.role, { event: ["create"] }),
      canUpdate: roleCan(member.role, { event: ["update"] }),
      canDelete: roleCan(member.role, { event: ["delete"] }),
      waitingEnabled,
      sessionsEnabled,
      confirmationsEnabled,
    },
  }
}
