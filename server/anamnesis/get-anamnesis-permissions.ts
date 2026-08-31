"use server"

import { roleCan } from "@/lib/auth/role-can"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"

import type { AnamnesisPermissions } from "./anamnesis-schema"

export async function getAnamnesisPermissions(): Promise<
  { data: AnamnesisPermissions } | { error: string }
> {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const { member } = context.data

  return {
    data: {
      canRead: roleCan(member.role, { anamnesis: ["read"] }),
      canFill: roleCan(member.role, { anamnesis: ["update"] }),
      canManageTemplate: roleCan(member.role, {
        anamnesisTemplate: ["update"],
      }),
    },
  }
}
