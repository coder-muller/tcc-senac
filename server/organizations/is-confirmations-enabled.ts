import { eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { organizationSettings } from "@/lib/db/schema"

export async function isConfirmationsEnabled(organizationId: string) {
  const [settings] = await db
    .select({
      confirmationsEnabled: organizationSettings.confirmationsEnabled,
    })
    .from(organizationSettings)
    .where(eq(organizationSettings.organizationId, organizationId))
    .limit(1)

  return settings?.confirmationsEnabled ?? false
}
