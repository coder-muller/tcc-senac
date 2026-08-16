import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments } from "@/lib/db/schema"
import { deleteObject } from "@/lib/storage/objects"

export async function listCustomerDocumentStorageKeys(input: {
  customerId: string
  organizationId: string
}) {
  const documents = await db
    .select({ storageKey: customerDocuments.storageKey })
    .from(customerDocuments)
    .where(
      and(
        eq(customerDocuments.customerId, input.customerId),
        eq(customerDocuments.organizationId, input.organizationId)
      )
    )

  return documents.map((document) => document.storageKey)
}

export async function deleteStorageObjects(keys: string[]) {
  for (const key of keys) {
    await deleteObject(key)
  }
}
