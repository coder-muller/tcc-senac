"use server"

import { and, asc, count, desc, eq, like, or, type SQL } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments } from "@/lib/db/schema"
import { requireCustomerAccess } from "@/server/customers/customer-access"
import { requireCustomerInOrganization } from "@/server/customers/require-customer-in-organization"
import { searchContains } from "@/server/search/search-term"

import {
  getCustomerDocumentsSchema,
  type CustomerDocumentSort,
  type GetCustomerDocumentsInput,
  type PaginatedDocuments,
} from "./document-schema"
import { toDocumentListItem } from "./map-document-list-item"

function orderClause(sort: CustomerDocumentSort) {
  switch (sort) {
    case "recent":
      return [desc(customerDocuments.createdAt), desc(customerDocuments.id)]
    case "oldest":
      return [asc(customerDocuments.createdAt), asc(customerDocuments.id)]
    case "name":
      return [asc(customerDocuments.label), asc(customerDocuments.id)]
  }
}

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

  const { customerId, type, sort, search, page, limit } = result.data
  const filters: SQL[] = [
    eq(customerDocuments.organizationId, context.data.organizationId),
    eq(customerDocuments.customerId, customerId),
  ]

  if (type === "image") {
    filters.push(like(customerDocuments.contentType, "image/%"))
  } else if (type === "pdf") {
    filters.push(eq(customerDocuments.contentType, "application/pdf"))
  }

  if (search) {
    const searchFilter = or(
      searchContains(customerDocuments.label, search),
      searchContains(customerDocuments.originalName, search)
    )
    if (searchFilter) filters.push(searchFilter)
  }

  const where = and(...filters)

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
        .orderBy(...orderClause(sort))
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
