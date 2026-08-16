"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments } from "@/lib/db/schema"
import { requireCustomerAccess } from "@/server/customers/customer-access"
import { deleteObject } from "@/lib/storage/objects"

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

  const [document] = await db
    .select({
      id: customerDocuments.id,
      storageKey: customerDocuments.storageKey,
    })
    .from(customerDocuments)
    .where(
      and(
        eq(customerDocuments.id, result.data.id),
        eq(customerDocuments.customerId, result.data.customerId),
        eq(customerDocuments.organizationId, context.data.organizationId)
      )
    )
    .limit(1)

  if (!document) {
    return { error: "Documento não encontrado" }
  }

  try {
    await deleteObject(document.storageKey)
  } catch {
    return { error: "Não foi possível excluir o arquivo. Tente novamente." }
  }

  const [deleted] = await db
    .delete(customerDocuments)
    .where(
      and(
        eq(customerDocuments.id, document.id),
        eq(customerDocuments.organizationId, context.data.organizationId)
      )
    )
    .returning({ id: customerDocuments.id })

  if (!deleted) {
    return { error: "Documento não encontrado" }
  }

  return { data: { success: true } }
}
