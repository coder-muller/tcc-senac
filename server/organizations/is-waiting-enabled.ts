import { eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { organizationSettings } from "@/lib/db/schema"

export async function isWaitingEnabled(organizationId: string) {
  const [settings] = await db
    .select({
      waitingEnabled: organizationSettings.waitingEnabled,
    })
    .from(organizationSettings)
    .where(eq(organizationSettings.organizationId, organizationId))
    .limit(1)

  return settings?.waitingEnabled ?? false
}
