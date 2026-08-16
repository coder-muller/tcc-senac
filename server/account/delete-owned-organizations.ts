import { and, eq, inArray } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments, members, organizations } from "@/lib/db/schema"
import { deleteStorageObjects } from "@/server/documents/delete-customer-objects"

/** Deletes every organization where the user is owner (members/invites cascade). */
export async function deleteOwnedOrganizations(userId: string) {
  const storageKeys = await db.transaction(async (tx) => {
    const ownedOrganizations = await tx
      .select({ id: members.organizationId })
      .from(members)
      .where(and(eq(members.userId, userId), eq(members.role, "owner")))

    const ownedOrganizationIds = ownedOrganizations.map(
      (organization) => organization.id
    )

    if (ownedOrganizationIds.length === 0) {
      return []
    }

    await tx
      .select({ id: organizations.id })
      .from(organizations)
      .where(inArray(organizations.id, ownedOrganizationIds))
      .for("update")

    const documents = await tx
      .select({ storageKey: customerDocuments.storageKey })
      .from(customerDocuments)
      .where(inArray(customerDocuments.organizationId, ownedOrganizationIds))

    await tx
      .delete(organizations)
      .where(inArray(organizations.id, ownedOrganizationIds))

    return documents.map((document) => document.storageKey)
  })

  try {
    await deleteStorageObjects(storageKeys)
  } catch {
    // organization rows are already gone; leftover objects are preferable to listed missing files
  }
}
