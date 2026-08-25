"use server"

import { roleCan } from "@/lib/auth/role-can"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"

import type { AuditPermissions } from "./audit-schema"

export async function getAuditPermissions(): Promise<
  { data: AuditPermissions } | { error: string }
> {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  return {
    data: {
      canRead: roleCan(context.data.member.role, { audit: ["read"] }),
    },
  }
}
