import { and, eq, inArray } from "drizzle-orm"

import { db } from "@/lib/db"
import { members, organizations } from "@/lib/db/schema"

/** Deletes every organization where the user is owner (members/invites cascade). */
export async function deleteOwnedOrganizations(userId: string) {
  await db.transaction(async (tx) => {
    const ownedOrganizations = await tx
      .select({ id: members.organizationId })
      .from(members)
      .where(and(eq(members.userId, userId), eq(members.role, "owner")))

    const ownedOrganizationIds = ownedOrganizations.map(
      (organization) => organization.id
    )

    if (ownedOrganizationIds.length > 0) {
      await tx
        .delete(organizations)
        .where(inArray(organizations.id, ownedOrganizationIds))
    }
  })
}
