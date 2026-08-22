"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments } from "@/lib/db/schema"
import { requireCustomerAccess } from "@/server/customers/customer-access"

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

  const [document] = await db
    .update(customerDocuments)
    .set({
      label: result.data.label,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(customerDocuments.id, result.data.id),
        eq(customerDocuments.customerId, result.data.customerId),
        eq(customerDocuments.organizationId, context.data.organizationId)
      )
    )
    .returning({
      id: customerDocuments.id,
      customerId: customerDocuments.customerId,
      historyId: customerDocuments.historyId,
      label: customerDocuments.label,
      originalName: customerDocuments.originalName,
      contentType: customerDocuments.contentType,
      sizeBytes: customerDocuments.sizeBytes,
      createdAt: customerDocuments.createdAt,
      updatedAt: customerDocuments.updatedAt,
    })

  if (!document) {
    return { error: "Documento não encontrado" }
  }

  return { data: document }
}
