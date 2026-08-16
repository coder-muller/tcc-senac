import { inArray } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments } from "@/lib/db/schema"
import { deleteObject } from "@/lib/storage/objects"

export async function listOrganizationDocumentStorageKeys(
  organizationIds: string[]
) {
  if (organizationIds.length === 0) {
    return []
  }

  const documents = await db
    .select({ storageKey: customerDocuments.storageKey })
    .from(customerDocuments)
    .where(inArray(customerDocuments.organizationId, organizationIds))

  return documents.map((document) => document.storageKey)
}

export async function deleteStorageObjects(keys: string[]) {
  for (const key of keys) {
    await deleteObject(key)
  }
}
