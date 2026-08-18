"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { transactions } from "@/lib/db/schema"

import { requireTransactionAccess } from "./transaction-access"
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

  const [deleted] = await db
    .delete(transactions)
    .where(
      and(
        eq(transactions.id, result.data.id),
        eq(transactions.organizationId, context.data.organizationId)
      )
    )
    .returning({ id: transactions.id })

  if (!deleted) {
    return { error: "Transação não encontrada" }
  }

  return { data: { success: true } }
}
