"use server"

import { eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { organizationSettings } from "@/lib/db/schema"

import { getActiveMemberContext } from "./get-active-member"
import type { OrganizationSettingsDetails } from "./organization-schema"

export async function getOrganizationSettings(): Promise<
  { data: OrganizationSettingsDetails } | { error: string }
> {
  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const [settings] = await db
    .select({
      waitingEnabled: organizationSettings.waitingEnabled,
      anamnesisEnabled: organizationSettings.anamnesisEnabled,
      sessionsEnabled: organizationSettings.sessionsEnabled,
      confirmationsEnabled: organizationSettings.confirmationsEnabled,
      eventOverlapAllowed: organizationSettings.eventOverlapAllowed,
    })
    .from(organizationSettings)
    .where(eq(organizationSettings.organizationId, context.data.organizationId))
    .limit(1)

  return {
    data: {
      waitingEnabled: settings?.waitingEnabled ?? false,
      anamnesisEnabled: settings?.anamnesisEnabled ?? false,
      sessionsEnabled: settings?.sessionsEnabled ?? false,
      confirmationsEnabled: settings?.confirmationsEnabled ?? false,
      eventOverlapAllowed: settings?.eventOverlapAllowed ?? false,
    },
  }
}
