import { and, eq, inArray } from "drizzle-orm"

import { db } from "@/lib/db"
import {
  customerDocuments,
  members,
  organizations,
  users,
} from "@/lib/db/schema"
import { avatarKeyPrefix } from "@/lib/storage/avatar-policy"
import { deleteObjectsWithPrefix } from "@/lib/storage/objects"
import { deleteStorageObjects } from "@/server/documents/delete-customer-objects"

/** Deletes every organization where the user is owner (members/invites cascade). */
export async function deleteOwnedOrganizations(
  userId: string,
  options?: { deleteUser?: boolean }
) {
  const deleted = await db.transaction(async (tx) => {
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

    return { documentStorageKeys, ownedOrganizationIds }
  })

  try {
    await deleteStorageObjects(deleted.documentStorageKeys)
  } catch {
    // organization rows are already gone; leftover objects are preferable to listed missing files
  }

  // The user's own avatars: the Better Auth delete path clears them in
  // afterDelete; the admin path (deleteUser option) does it here.
  const avatarPrefixes = [
    ...deleted.ownedOrganizationIds.map((id) => avatarKeyPrefix("orgs", id)),
    ...(options?.deleteUser ? [avatarKeyPrefix("users", userId)] : []),
  ]

  for (const prefix of avatarPrefixes) {
    try {
      await deleteObjectsWithPrefix(prefix)
    } catch {
      // rows are gone; unreachable avatar objects are harmless
    }
  }
}
