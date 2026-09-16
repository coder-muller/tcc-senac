"use server"

import { and, eq, inArray } from "drizzle-orm"

import { db } from "@/lib/db"
import { transactions } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { requireTransactionAccess } from "./transaction-access"
import { deleteTransactionsSchema } from "./transaction-schema"

// Deletes the whole batch or nothing: one linked transaction holds the rest
// back so the list never lands half-way.
export async function deleteTransactions(input: {
  ids: string[]
}): Promise<{ data: { deleted: number } } | { error: string }> {
  const result = deleteTransactionsSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Transações inválidas" }
  }

  const context = await requireTransactionAccess(
    "delete",
    "Você não tem permissão para excluir transações"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  const organizationId = context.data.organizationId
  const ids = [...new Set(result.data.ids)]

  const outcome = await db.transaction(async (tx) => {
    const found = await tx
      .select()
      .from(transactions)
      .where(
        and(
          inArray(transactions.id, ids),
          eq(transactions.organizationId, organizationId)
        )
      )
      .for("update")

    if (found.length !== ids.length) {
      return { kind: "missing" as const }
    }

    const eventLinked = found.filter((row) => row.eventId !== null).length

    if (eventLinked > 0) {
      return { kind: "event" as const, count: eventLinked }
    }

    // Deleting these would quietly reopen the parcels they settle, with no
    // trace of the payment being undone. That is what unpaying is for.
    const installmentLinked = found.filter(
      (row) => row.installmentId !== null
    ).length

    if (installmentLinked > 0) {
      return { kind: "installment" as const, count: installmentLinked }
    }

    await tx
      .delete(transactions)
      .where(
        and(
          inArray(transactions.id, ids),
          eq(transactions.organizationId, organizationId)
        )
      )

    return { kind: "deleted" as const, transactions: found }
  })

  if (outcome.kind === "missing") {
    return { error: "Uma das transações não foi encontrada" }
  }

  if (outcome.kind === "event") {
    return {
      error:
        outcome.count === 1
          ? "Uma das transações está vinculada a um evento e não pode ser excluída"
          : `${outcome.count} transações estão vinculadas a eventos e não podem ser excluídas`,
    }
  }

  if (outcome.kind === "installment") {
    return {
      error:
        outcome.count === 1
          ? "Uma das transações está vinculada a uma parcela e não pode ser excluída"
          : `${outcome.count} transações estão vinculadas a parcelas e não podem ser excluídas`,
    }
  }

  await Promise.all(
    outcome.transactions.map((transaction) =>
      tryRecordAuditLog({
        organizationId,
        actor,
        action: "transaction.delete",
        entityType: "transaction",
        entityId: transaction.id,
        entityLabel: transaction.description,
        previous: transaction,
        next: null,
      })
    )
  )

  publishRealtime({
    organizationId,
    topics: ["transactions"],
  })

  return { data: { deleted: outcome.transactions.length } }
}
