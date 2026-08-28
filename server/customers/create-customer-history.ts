"use server"

import { eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerHistory, users } from "@/lib/db/schema"
import { uniqueSurfaces } from "@/lib/odontogram"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { isOdontogramEnabled } from "@/server/organizations/is-odontogram-enabled"

import { requireCustomerAccess } from "./customer-access"
import {
  createCustomerHistorySchema,
  type CreateCustomerHistoryInput,
  type CustomerHistoryEntry,
} from "./customer-history-schema"
import { syncHistoryAttachments } from "./history-attachments"
import { mapHistoryEntry } from "./map-history-entry"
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

  const toothFdi = result.data.toothFdi ?? null
  const toothSurfaces = toothFdi
    ? uniqueSurfaces(result.data.toothSurfaces ?? [])
    : []

  if (toothFdi) {
    const odontogramEnabled = await isOdontogramEnabled(
      context.data.organizationId
    )

    if (!odontogramEnabled) {
      return { error: "Odontograma não está ativo nesta organização" }
    }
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
      toothFdi,
      toothSurfaces: toothFdi ? toothSurfaces : null,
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

  await tryRecordAuditLog({
    organizationId: context.data.organizationId,
    actor,
    action: "customer.history.create",
    entityType: "customer_history",
    entityId: entry.id,
    entityLabel: customer.data.name,
    previous: null,
    next: entry,
  })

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
    data: mapHistoryEntry(
      {
        id: entry.id,
        customerId: entry.customerId,
        description: entry.description,
        occurredOn: entry.occurredOn,
        toothFdi: entry.toothFdi,
        toothSurfaces: entry.toothSurfaces,
        createdAt: entry.createdAt,
        updatedAt: entry.updatedAt,
        authorId: author?.id ?? context.data.userId,
        authorName: author?.name ?? null,
        authorImage: author?.image ?? null,
      },
      synced.attachments
    ),
  }
}
