"use server"

import { and, count, desc, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments } from "@/lib/db/schema"
import { createPresignedGetUrl } from "@/lib/storage/objects"
import {
  isBrowserPreviewableImage,
  PRESIGNED_PREVIEW_EXPIRES_IN,
} from "@/lib/storage/upload-policy"
import { requireCustomerAccess } from "@/server/customers/customer-access"
import { requireCustomerInOrganization } from "@/server/customers/require-customer-in-organization"

import {
  getCustomerDocumentsSchema,
  type CustomerDocumentListItem,
  type GetCustomerDocumentsInput,
  type PaginatedDocuments,
} from "./document-schema"

async function toListItem(row: {
  id: string
  customerId: string
  label: string
  originalName: string
  contentType: string
  sizeBytes: number
  createdAt: Date
  updatedAt: Date
  storageKey: string
}): Promise<CustomerDocumentListItem> {
  const { storageKey, ...item } = row

  if (!isBrowserPreviewableImage(item.contentType)) {
    return { ...item, previewUrl: null }
  }

  try {
    const previewUrl = await createPresignedGetUrl({
      key: storageKey,
      disposition: "inline",
      filename: item.originalName,
      contentType: item.contentType,
      expiresIn: PRESIGNED_PREVIEW_EXPIRES_IN,
    })

    return { ...item, previewUrl }
  } catch {
    return { ...item, previewUrl: null }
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

    const data = await Promise.all(rows.map(toListItem))

    return {
      data,
      total: totalRows[0]?.total ?? 0,
    }
  } catch {
    return { error: "Não foi possível carregar os documentos" }
  }
}
