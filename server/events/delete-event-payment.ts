"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { events, transactions } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import {
  getAuditErrorMessage,
  recordAuditLog,
} from "@/server/audit/record-audit-log"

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

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  try {
    const outcome = await db.transaction(async (tx) => {
      const [payment] = await tx
        .select()
        .from(transactions)
        .where(
          and(
            eq(transactions.eventId, result.data.id),
            eq(transactions.organizationId, context.data.organizationId)
          )
        )
        .for("update")
        .limit(1)

      if (!payment) {
        return { ok: false as const }
      }

      const [event] = await tx
        .select({ title: events.title })
        .from(events)
        .where(
          and(
            eq(events.id, result.data.id),
            eq(events.organizationId, context.data.organizationId)
          )
        )
        .limit(1)

      const [deleted] = await tx
        .delete(transactions)
        .where(
          and(
            eq(transactions.id, payment.id),
            eq(transactions.organizationId, context.data.organizationId)
          )
        )
        .returning()

      if (!deleted) {
        return { ok: false as const }
      }

      await recordAuditLog(tx, {
        organizationId: context.data.organizationId,
        actor,
        action: "event.payment.delete",
        entityType: "event",
        entityId: result.data.id,
        entityLabel: event?.title ?? payment.description,
        previous: payment,
        next: null,
      })

      return { ok: true as const }
    })

    if (!outcome.ok) {
      return { error: "Pagamento não encontrado" }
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
