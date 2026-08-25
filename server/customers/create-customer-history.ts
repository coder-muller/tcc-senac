"use server"

import { eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerHistory, users } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import {
  getAuditErrorMessage,
  recordAuditLog,
} from "@/server/audit/record-audit-log"

import { requireCustomerAccess } from "./customer-access"
import {
  createCustomerHistorySchema,
  REMOVED_HISTORY_AUTHOR_NAME,
  type CreateCustomerHistoryInput,
  type CustomerHistoryEntry,
} from "./customer-history-schema"
import { syncHistoryAttachments } from "./history-attachments"
import { requireCustomerInOrganization } from "./require-customer-in-organization"

export async function createCustomerHistory(
  input: CreateCustomerHistoryInput
): Promise<{ data: CustomerHistoryEntry } | { error: string }> {
  const result = createCustomerHistorySchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireCustomerAccess(
    "create",
    "Você não tem permissão para criar registros"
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

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  const now = new Date()

  const [entry] = await db
    .insert(customerHistory)
    .values({
      id: crypto.randomUUID(),
      organizationId: context.data.organizationId,
      customerId: result.data.customerId,
      description: result.data.description,
      occurredOn: result.data.occurredOn,
      createdByUserId: context.data.userId,
      createdAt: now,
      updatedAt: now,
    })
    .returning()

  if (!entry) {
    return { error: "Não foi possível adicionar o registro" }
  }

  const synced = await syncHistoryAttachments({
    organizationId: context.data.organizationId,
    customerId: result.data.customerId,
    userId: context.data.userId,
    historyId: entry.id,
    documentIds: result.data.documentIds,
    uploads: result.data.uploads,
  })

  if ("error" in synced) {
    await db.delete(customerHistory).where(eq(customerHistory.id, entry.id))
    return { error: synced.error }
  }

  try {
    await recordAuditLog(db, {
      organizationId: context.data.organizationId,
      actor,
      action: "customer.history.create",
      entityType: "customer_history",
      entityId: entry.id,
      entityLabel: customer.data.name,
      previous: null,
      next: entry,
    })
  } catch (error) {
    await db.delete(customerHistory).where(eq(customerHistory.id, entry.id))
    const auditError = getAuditErrorMessage(error)

    if (auditError) {
      return { error: auditError }
    }

    throw error
  }

  const [author] = await db
    .select({
      id: users.id,
      name: users.name,
      image: users.image,
    })
    .from(users)
    .where(eq(users.id, context.data.userId))
    .limit(1)

  return {
    data: {
      id: entry.id,
      customerId: entry.customerId,
      description: entry.description,
      occurredOn: entry.occurredOn,
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
      author: {
        id: author?.id ?? context.data.userId,
        name: author?.name ?? REMOVED_HISTORY_AUTHOR_NAME,
        image: author?.image ?? null,
      },
      attachments: synced.attachments,
    },
  }
}
