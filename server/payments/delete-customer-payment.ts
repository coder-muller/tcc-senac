"use server"

import { and, eq, isNull } from "drizzle-orm"

import { db } from "@/lib/db"
import { transactions } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { publishRealtime } from "@/server/realtime/publish-realtime"
import { requireTransactionAccess } from "@/server/transactions/transaction-access"

import {
  deleteCustomerPaymentSchema,
  type DeleteCustomerPaymentInput,
} from "./customer-payment-schema"

/**
 * Removes a settled payment booked straight on a customer. A payment behind an
 * event is removed through the event, and an installment by unpaying it, so
 * this only ever reaches a transaction that hangs off the customer alone.
 */
export async function deleteCustomerPayment(
  input: DeleteCustomerPaymentInput
): Promise<{ data: { success: true } } | { error: string }> {
  const result = deleteCustomerPaymentSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireTransactionAccess(
    "delete",
    "Você não tem permissão para excluir transações"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const { organizationId } = context.data

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  try {
    const deleted = await db.transaction(async (tx) => {
      const [payment] = await tx
        .select()
        .from(transactions)
        .where(
          and(
            eq(transactions.id, result.data.id),
            eq(transactions.organizationId, organizationId),
            eq(transactions.type, "INCOME"),
            isNull(transactions.eventId),
            isNull(transactions.installmentId)
          )
        )
        .for("update")
        .limit(1)

      if (!payment?.customerId) {
        return null
      }

      const [removed] = await tx
        .delete(transactions)
        .where(
          and(
            eq(transactions.id, payment.id),
            eq(transactions.organizationId, organizationId)
          )
        )
        .returning()

      return removed ?? null
    })

    if (!deleted) {
      return { error: "Pagamento não encontrado" }
    }

    await tryRecordAuditLog({
      organizationId,
      actor,
      action: "customer.payment.delete",
      entityType: "customer",
      entityId: deleted.customerId ?? deleted.id,
      entityLabel: deleted.description,
      previous: deleted,
      next: null,
    })

    publishRealtime({ organizationId, topics: ["events", "transactions"] })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível excluir o pagamento" }
  }
}
