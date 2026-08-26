"use server"

import { roleCan } from "@/lib/auth/role-can"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"

export type ReportPermissions = {
  canRead: boolean
}

export async function getReportPermissions(): Promise<
  { data: ReportPermissions } | { error: string }
> {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  return {
    data: {
      canRead: roleCan(context.data.member.role, { report: ["read"] }),
    },
  }
}
