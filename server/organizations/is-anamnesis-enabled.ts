import { eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { organizationSettings } from "@/lib/db/schema"

export async function isAnamnesisEnabled(organizationId: string) {
  const [settings] = await db
    .select({
      anamnesisEnabled: organizationSettings.anamnesisEnabled,
    })
    .from(organizationSettings)
    .where(eq(organizationSettings.organizationId, organizationId))
    .limit(1)

  return settings?.anamnesisEnabled ?? false
}
