"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import {
  customerDocuments,
  customerHistory,
  type CustomerDocument,
} from "@/lib/db/schema"
import { requireCustomerAccess } from "@/server/customers/customer-access"
import { requireCustomerInOrganization } from "@/server/customers/require-customer-in-organization"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import {
  getAuditErrorMessage,
  recordAuditLog,
} from "@/server/audit/record-audit-log"

import {
  completeUploadSchema,
  type CompleteUploadInput,
  type CustomerDocumentListItem,
} from "./document-schema"
import { finalizeTmpUpload } from "./finalize-tmp-upload"

function toListItem(document: CustomerDocument): CustomerDocumentListItem {
  return {
    id: document.id,
    customerId: document.customerId,
    historyId: document.historyId,
    label: document.label,
    originalName: document.originalName,
    contentType: document.contentType,
    sizeBytes: document.sizeBytes,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  }
}

export async function completeUpload(
  input: CompleteUploadInput
): Promise<{ data: CustomerDocumentListItem } | { error: string }> {
  const result = completeUploadSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireCustomerAccess(
    "create",
    "Você não tem permissão para enviar documentos"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const customer = await requireCustomerInOrganization(
    result.data.customerId,
    context.data.organizationId
  )

  if ("error" in customer) {
    return { error: customer.error }
  }

  let historyId: string | null = null

  if (result.data.historyId) {
    const [history] = await db
      .select({ id: customerHistory.id })
      .from(customerHistory)
      .where(
        and(
          eq(customerHistory.id, result.data.historyId),
          eq(customerHistory.customerId, result.data.customerId),
          eq(customerHistory.organizationId, context.data.organizationId)
        )
      )
      .limit(1)

    if (!history) {
      return { error: "Registro não encontrado" }
    }

    historyId = history.id
  }

  const finalized = await finalizeTmpUpload({
    organizationId: context.data.organizationId,
    customerId: result.data.customerId,
    userId: context.data.userId,
    key: result.data.key,
    originalName: result.data.originalName,
    label: result.data.label,
    historyId,
  })

  if ("error" in finalized) {
    return finalized
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  try {
    await recordAuditLog(db, {
      organizationId: context.data.organizationId,
      actor,
      action: "customer.document.create",
      entityType: "customer_document",
      entityId: finalized.data.id,
      entityLabel: finalized.data.label,
      previous: null,
      next: finalized.data,
    })
  } catch (error) {
    await db
      .delete(customerDocuments)
      .where(eq(customerDocuments.id, finalized.data.id))
    const auditError = getAuditErrorMessage(error)

    if (auditError) {
      return { error: auditError }
    }

    throw error
  }

  return { data: toListItem(finalized.data) }
}
