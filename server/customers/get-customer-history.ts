"use server"

import { and, asc, desc, eq, gt, lt, or, type SQL } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerHistory, users } from "@/lib/db/schema"

import { requireCustomerAccess } from "./customer-access"
import {
  getCustomerHistorySchema,
  REMOVED_HISTORY_AUTHOR_NAME,
  type CustomerHistoryCursor,
  type CustomerHistoryEntry,
  type GetCustomerHistoryInput,
  type HistoryAttachment,
} from "./customer-history-schema"
import { listHistoryAttachments } from "./history-attachments"
import { requireCustomerInOrganization } from "./require-customer-in-organization"

type HistoryPage = {
  data: CustomerHistoryEntry[]
  nextCursor: CustomerHistoryCursor | null
}

function mapHistoryEntry(
  row: {
    id: string
    customerId: string
    description: string
    occurredOn: string
    createdAt: Date
    updatedAt: Date
    authorId: string | null
    authorName: string | null
    authorImage: string | null
  },
  attachments: HistoryAttachment[]
): CustomerHistoryEntry {
  return {
    id: row.id,
    customerId: row.customerId,
    description: row.description,
    occurredOn: row.occurredOn,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    author: {
      id: row.authorId,
      name: row.authorName ?? REMOVED_HISTORY_AUTHOR_NAME,
      image: row.authorImage,
    },
    attachments,
  }
}

export async function getCustomerHistory(
  input: GetCustomerHistoryInput
): Promise<HistoryPage | { error: string }> {
  const result = getCustomerHistorySchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireCustomerAccess(
    "read",
    "Você não tem permissão para ver clientes"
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

  const { customerId, cursor, limit } = result.data
  const filters: SQL[] = [
    eq(customerHistory.organizationId, context.data.organizationId),
    eq(customerHistory.customerId, customerId),
  ]

  if (cursor) {
    const cursorFilter = or(
      lt(customerHistory.occurredOn, cursor.occurredOn),
      and(
        eq(customerHistory.occurredOn, cursor.occurredOn),
        gt(customerHistory.createdAt, cursor.createdAt)
      ),
      and(
        eq(customerHistory.occurredOn, cursor.occurredOn),
        eq(customerHistory.createdAt, cursor.createdAt),
        gt(customerHistory.id, cursor.id)
      )
    )

    if (cursorFilter) {
      filters.push(cursorFilter)
    }
  }

  try {
    const rows = await db
      .select({
        id: customerHistory.id,
        customerId: customerHistory.customerId,
        description: customerHistory.description,
        occurredOn: customerHistory.occurredOn,
        createdAt: customerHistory.createdAt,
        updatedAt: customerHistory.updatedAt,
        authorId: users.id,
        authorName: users.name,
        authorImage: users.image,
      })
      .from(customerHistory)
      .leftJoin(users, eq(customerHistory.createdByUserId, users.id))
      .where(and(...filters))
      .orderBy(
        desc(customerHistory.occurredOn),
        asc(customerHistory.createdAt),
        asc(customerHistory.id)
      )
      .limit(limit + 1)

    const hasMore = rows.length > limit
    const page = hasMore ? rows.slice(0, limit) : rows
    const last = page[page.length - 1]
    const attachmentsByHistory = await listHistoryAttachments({
      organizationId: context.data.organizationId,
      customerId,
      historyIds: page.map((row) => row.id),
    })
    const data = page.map((row) =>
      mapHistoryEntry(row, attachmentsByHistory.get(row.id) ?? [])
    )

    return {
      data,
      nextCursor:
        hasMore && last
          ? {
              occurredOn: last.occurredOn,
              createdAt: last.createdAt,
              id: last.id,
            }
          : null,
    }
  } catch {
    return { error: "Não foi possível carregar o histórico" }
  }
}
