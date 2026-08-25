"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { transactions } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import {
  getAuditErrorMessage,
  recordAuditLog,
} from "@/server/audit/record-audit-log"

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

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  try {
    const deleted = await db.transaction(async (tx) => {
      const [previous] = await tx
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

      if (!previous) {
        return false
      }

      const [row] = await tx
        .delete(transactions)
        .where(eq(transactions.id, previous.id))
        .returning({ id: transactions.id })

      if (!row) {
        return false
      }

      await recordAuditLog(tx, {
        organizationId: context.data.organizationId,
        actor,
        action: "transaction.delete",
        entityType: "transaction",
        entityId: previous.id,
        entityLabel: previous.description,
        previous,
        next: null,
      })

      return true
    })

    if (!deleted) {
      return { error: "Transação não encontrada" }
    }

    return { data: { success: true } }
  } catch (error) {
    const auditError = getAuditErrorMessage(error)

    if (auditError) {
      return { error: auditError }
    }

    throw error
  }
}
