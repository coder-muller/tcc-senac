import { and, asc, eq, inArray, isNull, notInArray, or } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerDocuments } from "@/lib/db/schema"
import { MAX_FILES_PER_DROP } from "@/lib/storage/upload-policy"
import { finalizeTmpUpload } from "@/server/documents/finalize-tmp-upload"

import type { HistoryAttachment } from "./customer-history-schema"

export const HISTORY_ATTACHMENTS_MAX = MAX_FILES_PER_DROP

function toHistoryAttachment(row: {
  id: string
  label: string
  originalName: string
  contentType: string
}): HistoryAttachment {
  return {
    id: row.id,
    label: row.label,
    originalName: row.originalName,
    contentType: row.contentType,
  }
}

export async function listHistoryAttachments(input: {
  organizationId: string
  customerId: string
  historyIds: string[]
}): Promise<Map<string, HistoryAttachment[]>> {
  const grouped = new Map<string, HistoryAttachment[]>()

  for (const historyId of input.historyIds) {
    grouped.set(historyId, [])
  }

  if (input.historyIds.length === 0) {
    return grouped
  }

  const rows = await db
    .select({
      id: customerDocuments.id,
      historyId: customerDocuments.historyId,
      label: customerDocuments.label,
      originalName: customerDocuments.originalName,
      contentType: customerDocuments.contentType,
    })
    .from(customerDocuments)
    .where(
      and(
        eq(customerDocuments.organizationId, input.organizationId),
        eq(customerDocuments.customerId, input.customerId),
        inArray(customerDocuments.historyId, input.historyIds)
      )
    )
    .orderBy(asc(customerDocuments.createdAt), asc(customerDocuments.id))

  for (const row of rows) {
    if (!row.historyId) continue
    grouped.get(row.historyId)?.push(toHistoryAttachment(row))
  }

  return grouped
}

export async function syncHistoryAttachments(input: {
  organizationId: string
  customerId: string
  userId: string
  historyId: string
  documentIds: string[]
  uploads: Array<{ key: string; originalName: string }>
}): Promise<{ error: string } | { attachments: HistoryAttachment[] }> {
  const uniqueDocumentIds = [...new Set(input.documentIds)]

  if (
    uniqueDocumentIds.length + input.uploads.length >
    HISTORY_ATTACHMENTS_MAX
  ) {
    return {
      error: `No máximo ${HISTORY_ATTACHMENTS_MAX} anexos por registro`,
    }
  }

  if (uniqueDocumentIds.length > 0) {
    const rows = await db
      .select({
        id: customerDocuments.id,
        historyId: customerDocuments.historyId,
      })
      .from(customerDocuments)
      .where(
        and(
          eq(customerDocuments.organizationId, input.organizationId),
          eq(customerDocuments.customerId, input.customerId),
          inArray(customerDocuments.id, uniqueDocumentIds)
        )
      )

    if (rows.length !== uniqueDocumentIds.length) {
      return { error: "Documento não encontrado" }
    }

    const stolen = rows.find(
      (row) => row.historyId != null && row.historyId !== input.historyId
    )

    if (stolen) {
      return { error: "Documento já vinculado a outro registro" }
    }
  }

  const now = new Date()

  await db.transaction(async (tx) => {
    if (uniqueDocumentIds.length === 0) {
      await tx
        .update(customerDocuments)
        .set({ historyId: null, updatedAt: now })
        .where(
          and(
            eq(customerDocuments.organizationId, input.organizationId),
            eq(customerDocuments.customerId, input.customerId),
            eq(customerDocuments.historyId, input.historyId)
          )
        )
      return
    }

    await tx
      .update(customerDocuments)
      .set({ historyId: null, updatedAt: now })
      .where(
        and(
          eq(customerDocuments.organizationId, input.organizationId),
          eq(customerDocuments.customerId, input.customerId),
          eq(customerDocuments.historyId, input.historyId),
          notInArray(customerDocuments.id, uniqueDocumentIds)
        )
      )

    await tx
      .update(customerDocuments)
      .set({ historyId: input.historyId, updatedAt: now })
      .where(
        and(
          eq(customerDocuments.organizationId, input.organizationId),
          eq(customerDocuments.customerId, input.customerId),
          inArray(customerDocuments.id, uniqueDocumentIds),
          or(
            isNull(customerDocuments.historyId),
            eq(customerDocuments.historyId, input.historyId)
          )
        )
      )
  })

  for (const upload of input.uploads) {
    const finalized = await finalizeTmpUpload({
      organizationId: input.organizationId,
      customerId: input.customerId,
      userId: input.userId,
      key: upload.key,
      originalName: upload.originalName,
      historyId: input.historyId,
    })

    if ("error" in finalized) {
      return finalized
    }
  }

  const attachments = await listHistoryAttachments({
    organizationId: input.organizationId,
    customerId: input.customerId,
    historyIds: [input.historyId],
  })

  return { attachments: attachments.get(input.historyId) ?? [] }
}
