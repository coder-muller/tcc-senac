"use server"

import { db } from "@/lib/db"
import { isUniqueViolation } from "@/lib/db/errors"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { requireEventAccess } from "./event-access"

/** Thrown inside the transaction so the rows already booked are rolled back. */
class BatchPaymentError extends Error {}
import { payInstallmentInTransaction } from "./pay-installment"
import {
  payEventInstallmentsSchema,
  type PayEventInstallmentsInput,
} from "./series-schema"

/**
 * Pays several installments with one date and method, one transaction per
 * installment, all inside a single database transaction: either every row is
 * booked or none is, and the error names the one that refused.
 */
export async function payEventInstallments(
  input: PayEventInstallmentsInput
): Promise<{ data: { count: number } } | { error: string }> {
  const result = payEventInstallmentsSchema.safeParse(input)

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

  // Locks are taken in id order, so two overlapping batches cannot wait on
  // each other's rows in opposite order and deadlock.
  const ids = Array.from(new Set(result.data.ids)).sort()

  try {
    const paid = await db.transaction(async (tx) => {
      const steps: Awaited<ReturnType<typeof payInstallmentInTransaction>>[] =
        []

      for (const [index, installmentId] of ids.entries()) {
        const step = await payInstallmentInTransaction(tx, {
          organizationId: context.data.organizationId,
          userId: context.data.userId,
          role: context.data.member.role,
          installmentId,
          occurredOn: result.data.occurredOn,
          paymentMethod: result.data.paymentMethod,
        })

        if (!step.ok) {
          throw new BatchPaymentError(
            ids.length === 1
              ? step.error
              : `${step.error} (${index + 1}ª de ${ids.length}). Nenhuma foi registrada.`
          )
        }

        steps.push(step)
      }

      return steps
    })

    for (const step of paid) {
      if (!step.ok) continue

      await tryRecordAuditLog({
        organizationId: context.data.organizationId,
        actor,
        action: "event.installment.pay",
        entityType: "event",
        entityId: step.event?.id ?? step.transaction.id,
        entityLabel: step.event?.title ?? step.transaction.description,
        previous: null,
        next: step.transaction,
      })
    }

    publishRealtime({
      organizationId: context.data.organizationId,
      topics: ["events", "transactions"],
    })

    return { data: { count: paid.length } }
  } catch (error) {
    if (error instanceof BatchPaymentError) {
      return { error: error.message }
    }

    if (isUniqueViolation(error)) {
      return { error: "Uma das parcelas já foi paga" }
    }

    return { error: "Não foi possível registrar os pagamentos" }
  }
}
