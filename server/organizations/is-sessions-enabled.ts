import { eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { organizationSettings } from "@/lib/db/schema"

export async function isSessionsEnabled(organizationId: string) {
  const [settings] = await db
    .select({
      sessionsEnabled: organizationSettings.sessionsEnabled,
    })
    .from(organizationSettings)
    .where(eq(organizationSettings.organizationId, organizationId))
    .limit(1)

  return settings?.sessionsEnabled ?? false
}
