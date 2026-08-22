"use server"

import { and, count, desc, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments } from "@/lib/db/schema"
import { requireCustomerAccess } from "@/server/customers/customer-access"
import { requireCustomerInOrganization } from "@/server/customers/require-customer-in-organization"

import {
  getCustomerDocumentsSchema,
  type GetCustomerDocumentsInput,
  type PaginatedDocuments,
} from "./document-schema"
import { toDocumentListItem } from "./map-document-list-item"

export async function getCustomerDocuments(
  input: GetCustomerDocumentsInput
): Promise<PaginatedDocuments | { error: string }> {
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

  const { customerId, page, limit } = result.data
  const where = and(
    eq(customerDocuments.organizationId, context.data.organizationId),
    eq(customerDocuments.customerId, customerId)
  )

  try {
    const [rows, totalRows] = await Promise.all([
      db
        .select({
          id: customerDocuments.id,
          customerId: customerDocuments.customerId,
          historyId: customerDocuments.historyId,
          label: customerDocuments.label,
          originalName: customerDocuments.originalName,
          contentType: customerDocuments.contentType,
          sizeBytes: customerDocuments.sizeBytes,
          createdAt: customerDocuments.createdAt,
          updatedAt: customerDocuments.updatedAt,
          storageKey: customerDocuments.storageKey,
        })
        .from(customerDocuments)
        .where(where)
        .orderBy(desc(customerDocuments.createdAt), desc(customerDocuments.id))
        .limit(limit)
        .offset((page - 1) * limit),
      db.select({ total: count() }).from(customerDocuments).where(where),
    ])

    const data = await Promise.all(rows.map(toDocumentListItem))

    return {
      data,
      total: totalRows[0]?.total ?? 0,
    }
  } catch {
    return { error: "Não foi possível carregar os documentos" }
  }
}
