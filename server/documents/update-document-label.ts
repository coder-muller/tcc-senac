"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments } from "@/lib/db/schema"
import { requireCustomerAccess } from "@/server/customers/customer-access"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"

import {
  updateDocumentLabelSchema,
  type CustomerDocumentListItem,
  type UpdateDocumentLabelInput,
} from "./document-schema"

export async function updateDocumentLabel(
  input: UpdateDocumentLabelInput
): Promise<{ data: CustomerDocumentListItem } | { error: string }> {
  const result = updateDocumentLabelSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireCustomerAccess(
    "update",
    "Você não tem permissão para renomear documentos"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  const outcome = await db.transaction(async (tx) => {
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

    const [updated] = await tx
      .update(customerDocuments)
      .set({
        label: result.data.label,
        updatedAt: new Date(),
      })
      .where(eq(customerDocuments.id, existing.id))
      .returning()

    if (!updated) {
      return null
    }

    return { existing, updated }
  })

  if (!outcome) {
    return { error: "Documento não encontrado" }
  }

  await tryRecordAuditLog({
    organizationId: context.data.organizationId,
    actor,
    action: "customer.document.update",
    entityType: "customer_document",
    entityId: outcome.updated.id,
    entityLabel: outcome.updated.label,
    previous: outcome.existing,
    next: outcome.updated,
  })

  return {
    data: {
      id: outcome.updated.id,
      customerId: outcome.updated.customerId,
      historyId: outcome.updated.historyId,
      label: outcome.updated.label,
      originalName: outcome.updated.originalName,
      contentType: outcome.updated.contentType,
      sizeBytes: outcome.updated.sizeBytes,
      createdAt: outcome.updated.createdAt,
      updatedAt: outcome.updated.updatedAt,
    },
  }
}
