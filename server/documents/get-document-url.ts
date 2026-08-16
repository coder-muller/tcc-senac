"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments } from "@/lib/db/schema"
import { requireCustomerAccess } from "@/server/customers/customer-access"
import { createPresignedGetUrl } from "@/lib/storage/objects"

import {
  getDocumentUrlSchema,
  type GetDocumentUrlInput,
} from "./document-schema"

export async function getDocumentUrl(
  input: GetDocumentUrlInput
): Promise<{ data: { url: string } } | { error: string }> {
  const result = getDocumentUrlSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireCustomerAccess(
    "read",
    "Você não tem permissão para ver documentos"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const [document] = await db
    .select({
      storageKey: customerDocuments.storageKey,
      originalName: customerDocuments.originalName,
      contentType: customerDocuments.contentType,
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
    const url = await createPresignedGetUrl({
      key: document.storageKey,
      disposition: result.data.disposition,
      filename: document.originalName,
      contentType: document.contentType,
    })

    return { data: { url } }
  } catch {
    return { error: "Não foi possível abrir o arquivo. Tente novamente." }
  }
}
