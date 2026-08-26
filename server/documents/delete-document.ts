"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments } from "@/lib/db/schema"
import { requireCustomerAccess } from "@/server/customers/customer-access"
import { deleteObject } from "@/lib/storage/objects"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"

import {
  deleteDocumentSchema,
  type DeleteDocumentInput,
} from "./document-schema"

export async function deleteDocument(
  input: DeleteDocumentInput
): Promise<{ data: { success: true } } | { error: string }> {
  const result = deleteDocumentSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Documento inválido" }
  }

  const context = await requireCustomerAccess(
    "delete",
    "Você não tem permissão para excluir documentos"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  const deleted = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(customerDocuments)
      .where(
        and(
          eq(customerDocuments.id, result.data.id),
          eq(customerDocuments.customerId, result.data.customerId),
          eq(customerDocuments.organizationId, context.data.organizationId)
        )
      )
      .for("update")
      .limit(1)

    if (!existing) {
      return null
    }

    const [removed] = await tx
      .delete(customerDocuments)
      .where(eq(customerDocuments.id, existing.id))
      .returning({
        id: customerDocuments.id,
        storageKey: customerDocuments.storageKey,
      })

    if (!removed) {
      return null
    }

    return { existing, removed }
  })

  if (!deleted) {
    return { error: "Documento não encontrado" }
  }

  await tryRecordAuditLog({
    organizationId: context.data.organizationId,
    actor,
    action: "customer.document.delete",
    entityType: "customer_document",
    entityId: deleted.existing.id,
    entityLabel: deleted.existing.label,
    previous: deleted.existing,
    next: null,
  })

  try {
    await deleteObject(deleted.removed.storageKey)
  } catch {
    // row is already gone; leftover object is preferable to a listed missing file
  }

  return { data: { success: true } }
}
