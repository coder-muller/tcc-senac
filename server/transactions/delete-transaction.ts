"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { transactions } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { requireTransactionAccess } from "./transaction-access"
import { requireTransactionInOrganization } from "./require-transaction-in-organization"
import { transactionIdSchema } from "./transaction-schema"

export async function deleteTransaction(input: {
  id: string
}): Promise<{ data: { success: true } } | { error: string }> {
  const result = transactionIdSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Transação inválida" }
  }

  const context = await requireTransactionAccess(
    "delete",
    "Você não tem permissão para excluir transações"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const existing = await requireTransactionInOrganization(
    result.data.id,
    context.data.organizationId
  )

  if ("error" in existing) {
    return { error: existing.error }
  }

  if (existing.data.eventId !== null) {
    return {
      error:
        "Esta transação está vinculada a um evento e não pode ser excluída",
    }
  }

  // Deleting it here would quietly reopen the parcel it settles, with no trace
  // of the payment being undone. That is what unpaying is for.
  if (existing.data.installmentId !== null) {
    return {
      error:
        "Esta transação está vinculada a uma parcela e não pode ser excluída",
    }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  const previous = await db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(transactions)
      .where(
        and(
          eq(transactions.id, result.data.id),
          eq(transactions.organizationId, context.data.organizationId)
        )
      )
      .for("update")
      .limit(1)

    if (!row) {
      return null
    }

    const [deleted] = await tx
      .delete(transactions)
      .where(eq(transactions.id, row.id))
      .returning({ id: transactions.id })

    if (!deleted) {
      return null
    }

    return row
  })

  if (!previous) {
    return { error: "Transação não encontrada" }
  }

  await tryRecordAuditLog({
    organizationId: context.data.organizationId,
    actor,
    action: "transaction.delete",
    entityType: "transaction",
    entityId: previous.id,
    entityLabel: previous.description,
    previous,
    next: null,
  })

  publishRealtime({
    organizationId: context.data.organizationId,
    topics: ["transactions"],
  })

  return { data: { success: true } }
}
