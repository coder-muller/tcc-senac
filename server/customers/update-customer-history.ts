"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerHistory, users } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import {
  getAuditErrorMessage,
  recordAuditLog,
} from "@/server/audit/record-audit-log"

import { requireCustomerAccess } from "./customer-access"
import {
  REMOVED_HISTORY_AUTHOR_NAME,
  updateCustomerHistorySchema,
  type CustomerHistoryEntry,
  type UpdateCustomerHistoryInput,
} from "./customer-history-schema"
import { syncHistoryAttachments } from "./history-attachments"

export async function updateCustomerHistory(
  input: UpdateCustomerHistoryInput
): Promise<{ data: CustomerHistoryEntry } | { error: string }> {
  const result = updateCustomerHistorySchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireCustomerAccess(
    "update",
    "Você não tem permissão para editar registros"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  const [existing] = await db
    .select()
    .from(customerHistory)
    .where(
      and(
        eq(customerHistory.id, result.data.id),
        eq(customerHistory.customerId, result.data.customerId),
        eq(customerHistory.organizationId, context.data.organizationId)
      )
    )
    .limit(1)

  if (!existing) {
    return { error: "Registro não encontrado" }
  }

  const synced = await syncHistoryAttachments({
    organizationId: context.data.organizationId,
    customerId: result.data.customerId,
    userId: context.data.userId,
    historyId: existing.id,
    documentIds: result.data.documentIds,
    uploads: result.data.uploads,
  })

  if ("error" in synced) {
    return synced
  }

  const [entry] = await db
    .update(customerHistory)
    .set({
      description: result.data.description,
      occurredOn: result.data.occurredOn,
      updatedAt: new Date(),
    })
    .where(eq(customerHistory.id, result.data.id))
    .returning()

  if (!entry) {
    return { error: "Não foi possível atualizar o registro" }
  }

  try {
    await recordAuditLog(db, {
      organizationId: context.data.organizationId,
      actor,
      action: "customer.history.update",
      entityType: "customer_history",
      entityId: entry.id,
      entityLabel: entry.description,
      previous: existing,
      next: entry,
    })
  } catch (error) {
    const auditError = getAuditErrorMessage(error)

    if (auditError) {
      return { error: auditError }
    }

    throw error
  }

  const [author] = entry.createdByUserId
    ? await db
        .select({
          id: users.id,
          name: users.name,
          image: users.image,
        })
        .from(users)
        .where(eq(users.id, entry.createdByUserId))
        .limit(1)
    : [undefined]

  return {
    data: {
      id: entry.id,
      customerId: entry.customerId,
      description: entry.description,
      occurredOn: entry.occurredOn,
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
      author: {
        id: author?.id ?? entry.createdByUserId,
        name: author?.name ?? REMOVED_HISTORY_AUTHOR_NAME,
        image: author?.image ?? null,
      },
      attachments: synced.attachments,
    },
  }
}
