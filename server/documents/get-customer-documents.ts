"use server"

import { and, desc, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments } from "@/lib/db/schema"
import { requireCustomerAccess } from "@/server/customers/customer-access"
import { requireCustomerInOrganization } from "@/server/customers/require-customer-in-organization"

import {
  getCustomerDocumentsSchema,
  type CustomerDocumentListItem,
  type GetCustomerDocumentsInput,
} from "./document-schema"

export async function getCustomerDocuments(
  input: GetCustomerDocumentsInput
): Promise<{ data: CustomerDocumentListItem[] } | { error: string }> {
  const result = getCustomerDocumentsSchema.safeParse(input)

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

  const customer = await requireCustomerInOrganization(
    result.data.customerId,
    context.data.organizationId
  )

  if ("error" in customer) {
    return { error: customer.error }
  }

  try {
    const documents = await db
      .select({
        id: customerDocuments.id,
        customerId: customerDocuments.customerId,
        label: customerDocuments.label,
        originalName: customerDocuments.originalName,
        contentType: customerDocuments.contentType,
        sizeBytes: customerDocuments.sizeBytes,
        createdAt: customerDocuments.createdAt,
        updatedAt: customerDocuments.updatedAt,
      })
      .from(customerDocuments)
      .where(
        and(
          eq(customerDocuments.organizationId, context.data.organizationId),
          eq(customerDocuments.customerId, result.data.customerId)
        )
      )
      .orderBy(desc(customerDocuments.createdAt), desc(customerDocuments.id))

    return { data: documents }
  } catch {
    return { error: "Não foi possível carregar os documentos" }
  }
}
