"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { transactions } from "@/lib/db/schema"

import { requireEventAccess } from "./event-access"
import {
  deleteEventPaymentSchema,
  type DeleteEventPaymentInput,
} from "./event-payment-schema"

export async function deleteEventPayment(
  input: DeleteEventPaymentInput
): Promise<{ data: { success: true } } | { error: string }> {
  const result = deleteEventPaymentSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireEventAccess(
    "update",
    "Você não tem permissão para atualizar eventos"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const deleted = await db
    .delete(transactions)
    .where(
      and(
        eq(transactions.eventId, result.data.id),
        eq(transactions.organizationId, context.data.organizationId)
      )
    )
    .returning({ id: transactions.id })

  if (deleted.length === 0) {
    return { error: "Pagamento não encontrado" }
  }

  return { data: { success: true } }
}
