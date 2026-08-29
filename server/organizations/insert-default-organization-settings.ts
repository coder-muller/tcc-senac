import { db } from "@/lib/db"
import { organizationSettings } from "@/lib/db/schema"

export async function insertDefaultOrganizationSettings(
  organizationId: string
) {
  const now = new Date()

  await db
    .insert(organizationSettings)
    .values({
      organizationId,
      waitingEnabled: false,
      eventOverlapAllowed: false,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing()
}
