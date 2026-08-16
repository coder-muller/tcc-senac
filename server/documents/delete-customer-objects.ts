import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments } from "@/lib/db/schema"
import { deleteObject } from "@/lib/storage/objects"

export async function deleteCustomerDocumentObjects(input: {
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

  for (const document of documents) {
    await deleteObject(document.storageKey)
  }
}
