"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments } from "@/lib/db/schema"
import { requireCustomerAccess } from "@/server/customers/customer-access"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import {
  getAuditErrorMessage,
  recordAuditLog,
} from "@/server/audit/record-audit-log"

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

  try {
    const document = await db.transaction(async (tx) => {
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

      await recordAuditLog(tx, {
        organizationId: context.data.organizationId,
        actor,
        action: "customer.document.update",
        entityType: "customer_document",
        entityId: updated.id,
        entityLabel: updated.label,
        previous: existing,
        next: updated,
      })

      return updated
    })

    if (!document) {
      return { error: "Documento não encontrado" }
    }

    return {
      data: {
        id: document.id,
        customerId: document.customerId,
        historyId: document.historyId,
        label: document.label,
        originalName: document.originalName,
        contentType: document.contentType,
        sizeBytes: document.sizeBytes,
        createdAt: document.createdAt,
        updatedAt: document.updatedAt,
      },
    }
  } catch (error) {
    const auditError = getAuditErrorMessage(error)

    if (auditError) {
      return { error: auditError }
    }

    throw error
  }
}
