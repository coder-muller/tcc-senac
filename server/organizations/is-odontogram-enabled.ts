import { eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { organizationSettings } from "@/lib/db/schema"

export async function isOdontogramEnabled(organizationId: string) {
  const [settings] = await db
    .select({
      odontogramEnabled: organizationSettings.odontogramEnabled,
    })
    .from(organizationSettings)
    .where(eq(organizationSettings.organizationId, organizationId))
    .limit(1)

  return settings?.odontogramEnabled ?? false
}
