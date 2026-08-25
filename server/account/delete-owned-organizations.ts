import { and, eq, inArray } from "drizzle-orm"

import { db } from "@/lib/db"
import {
  customerDocuments,
  members,
  organizations,
  users,
} from "@/lib/db/schema"
import { deleteStorageObjects } from "@/server/documents/delete-customer-objects"

/** Deletes every organization where the user is owner (members/invites cascade). */
export async function deleteOwnedOrganizations(
  userId: string,
  options?: { deleteUser?: boolean }
) {
  const storageKeys = await db.transaction(async (tx) => {
    const ownedOrganizations = await tx
      .select({ id: members.organizationId })
      .from(members)
      .where(and(eq(members.userId, userId), eq(members.role, "owner")))

    const ownedOrganizationIds = ownedOrganizations.map(
      (organization) => organization.id
    )

    let documentStorageKeys: string[] = []

    if (ownedOrganizationIds.length > 0) {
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

      documentStorageKeys = documents.map((document) => document.storageKey)
    }

    if (options?.deleteUser) {
      await tx.delete(users).where(eq(users.id, userId))
    }

    return documentStorageKeys
  })

  try {
    await deleteStorageObjects(storageKeys)
  } catch {
    // organization rows are already gone; leftover objects are preferable to listed missing files
  }
}
