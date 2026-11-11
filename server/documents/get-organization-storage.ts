"use server"

import { and, asc, count, desc, eq, like, or, type SQL } from "drizzle-orm"
import { headers } from "next/headers"

import { auth } from "@/lib/auth/server"
import { db } from "@/lib/db"
import { customerDocuments, customers } from "@/lib/db/schema"
import { ilikeContains } from "@/server/admin/ilike"
import { getActiveMemberContext } from "@/server/organizations/get-active-member"

import {
  getOrganizationStorageSchema,
  type GetOrganizationStorageInput,
  type OrganizationStorage,
  type OrganizationStorageSort,
} from "./document-schema"
import { getStorageQuota } from "./get-storage-quota"
import { toDocumentListItem } from "./map-document-list-item"

/** A page of the infinite list: `nextPageFromTotal` reads `page`/`limit`. */
export type OrganizationStoragePage = OrganizationStorage & {
  page: number
  limit: number
}

function orderClause(sort: OrganizationStorageSort) {
  switch (sort) {
    case "size":
      return [desc(customerDocuments.sizeBytes), desc(customerDocuments.id)]
    case "recent":
      return [desc(customerDocuments.createdAt), desc(customerDocuments.id)]
    case "name":
      return [asc(customerDocuments.label), desc(customerDocuments.id)]
  }
}

export async function getOrganizationStorage(
  input: GetOrganizationStorageInput
): Promise<OrganizationStoragePage | { error: string }> {
  const result = getOrganizationStorageSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await getActiveMemberContext()

  if ("error" in context) {
    return { error: context.error }
  }

  const hasPermission = await auth.api.hasPermission({
    headers: await headers(),
    body: {
      organizationId: context.data.organizationId,
      permissions: { organization: ["update"] },
    },
  })

  if (!hasPermission.success) {
    return { error: "Você não tem permissão para ver o armazenamento" }
  }

  const { search, type, sort, page, limit } = result.data
  const organizationId = context.data.organizationId
  const filters: SQL[] = [eq(customerDocuments.organizationId, organizationId)]

  if (type === "image") {
    filters.push(like(customerDocuments.contentType, "image/%"))
  } else if (type === "pdf") {
    filters.push(eq(customerDocuments.contentType, "application/pdf"))
  }

  if (search) {
    const searchFilter = or(
      ilikeContains(customerDocuments.label, search),
      ilikeContains(customerDocuments.originalName, search),
      ilikeContains(customers.name, search)
    )
    if (searchFilter) filters.push(searchFilter)
  }

  const where = and(...filters)

  try {
    const [rows, totalRows, fileCountRows, quota] = await Promise.all([
      db
        .select({
          id: customerDocuments.id,
          customerId: customerDocuments.customerId,
          customerName: customers.name,
          label: customerDocuments.label,
          originalName: customerDocuments.originalName,
          contentType: customerDocuments.contentType,
          sizeBytes: customerDocuments.sizeBytes,
          createdAt: customerDocuments.createdAt,
          updatedAt: customerDocuments.updatedAt,
          storageKey: customerDocuments.storageKey,
        })
        .from(customerDocuments)
        .innerJoin(customers, eq(customers.id, customerDocuments.customerId))
        .where(where)
        .orderBy(...orderClause(sort))
        .limit(limit)
        .offset((page - 1) * limit),
      db
        .select({
          total: count(),
        })
        .from(customerDocuments)
        .innerJoin(customers, eq(customers.id, customerDocuments.customerId))
        .where(where),
      db
        .select({
          fileCount: count(),
        })
        .from(customerDocuments)
        .where(eq(customerDocuments.organizationId, organizationId)),
      getStorageQuota(organizationId),
    ])

    const data = await Promise.all(
      rows.map(async ({ customerName, ...row }) => ({
        ...(await toDocumentListItem(row)),
        customerName,
      }))
    )

    return {
      usedBytes: quota.usedBytes,
      limitBytes: quota.limitBytes,
      // The usage card counts the whole organization; `total` is the filtered list.
      fileCount: fileCountRows[0]?.fileCount ?? 0,
      data,
      total: totalRows[0]?.total ?? 0,
      page,
      limit,
    }
  } catch {
    return { error: "Não foi possível carregar o armazenamento" }
  }
}
