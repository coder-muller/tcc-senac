"use server"

import { and, eq, inArray } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments } from "@/lib/db/schema"
import { deleteObject } from "@/lib/storage/objects"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { requireCustomerAccess } from "@/server/customers/customer-access"

import {
  deleteDocumentsSchema,
  type DeleteDocumentsInput,
} from "./document-schema"

// Deletes the whole batch or nothing: one missing id holds the rest back
// so the list never lands half-way.
export async function deleteDocuments(
  input: DeleteDocumentsInput
): Promise<{ data: { deleted: number } } | { error: string }> {
  const result = deleteDocumentsSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Documentos inválidos" }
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

  const organizationId = context.data.organizationId
  const ids = [...new Set(result.data.ids)]

  const outcome = await db.transaction(async (tx) => {
    const found = await tx
      .select()
      .from(customerDocuments)
      .where(
        and(
          inArray(customerDocuments.id, ids),
          eq(customerDocuments.organizationId, organizationId)
        )
      )
      .for("update")

    if (found.length !== ids.length) {
      return { kind: "missing" as const }
    }

    await tx
      .delete(customerDocuments)
      .where(
        and(
          inArray(customerDocuments.id, ids),
          eq(customerDocuments.organizationId, organizationId)
        )
      )

    return { kind: "deleted" as const, documents: found }
  })

  if (outcome.kind === "missing") {
    return { error: "Um dos documentos não foi encontrado" }
  }

  await Promise.all(
    outcome.documents.map((document) =>
      tryRecordAuditLog({
        organizationId,
        actor,
        action: "customer.document.delete",
        entityType: "customer_document",
        entityId: document.id,
        entityLabel: document.label,
        previous: document,
        next: null,
      })
    )
  )

  await Promise.all(
    outcome.documents.map(async (document) => {
      try {
        await deleteObject(document.storageKey)
      } catch {
        // row is already gone; leftover object is preferable to a listed missing file
      }
    })
  )

  return { data: { deleted: outcome.documents.length } }
}
