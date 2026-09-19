"use server"

import { and, asc, eq, inArray } from "drizzle-orm"

import { roleCan } from "@/lib/auth/role-can"
import { db } from "@/lib/db"
import { eventInstallments, events, transactions } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { requireEventAccess } from "./event-access"
import { requireInstallmentPermission } from "./require-installment-permission"
import { deleteSessionInTransaction } from "./series-sessions"
import {
  deleteEventInstallmentSchema,
  type DeleteEventInstallmentInput,
} from "./installment-schema"

function installmentPaymentPrefix(number: number, totalCount: number) {
  return `Pagamento ${number}/${totalCount}`
}

/** Keeps the rest of the label when a plan is renumbered, e.g. 2/3 → 1/2. */
function renumberInstallmentPaymentDescription(
  description: string,
  previousNumber: number,
  previousTotalCount: number,
  number: number,
  totalCount: number
) {
  const previous = installmentPaymentPrefix(previousNumber, previousTotalCount)

  if (!description.startsWith(previous)) {
    return description
  }

  return `${installmentPaymentPrefix(number, totalCount)}${description.slice(previous.length)}`
}

export async function deleteEventInstallment(
  input: DeleteEventInstallmentInput
): Promise<{ data: { success: true } } | { error: string }> {
  const result = deleteEventInstallmentSchema.safeParse(input)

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
      const [installment] = await tx
        .select()
        .from(eventInstallments)
        .where(
          and(
            eq(eventInstallments.id, result.data.id),
            eq(eventInstallments.organizationId, context.data.organizationId)
          )
        )
        .for("update")
        .limit(1)

      if (!installment) {
        return { ok: false as const, error: "Parcela não encontrada" }
      }

      const denied = requireInstallmentPermission(
        installment,
        context.data.member.role,
        { transaction: ["delete"] },
        "Você não tem permissão para excluir transações"
      )

      if (denied) {
        return { ok: false as const, error: denied.error }
      }

      const [payment] = await tx
        .select({ id: transactions.id })
        .from(transactions)
        .where(
          and(
            eq(transactions.installmentId, installment.id),
            eq(transactions.organizationId, context.data.organizationId)
          )
        )
        .limit(1)

      if (payment) {
        return {
          ok: false as const,
          error: "Desfaça o pagamento antes de editar a parcela",
        }
      }

      // Absent for an installment booked straight on the customer.
      const [event] = installment.eventId
        ? await tx
            .select()
            .from(events)
            .where(
              and(
                eq(events.id, installment.eventId),
                eq(events.organizationId, context.data.organizationId)
              )
            )
            .limit(1)
        : []

      if (installment.eventId && !event) {
        return { ok: false as const, error: "Parcela não encontrada" }
      }

      // A session's charge is the session: removing it from the payments tab
      // removes the session from the package, the same way the calendar does.
      if (event?.seriesId) {
        if (!roleCan(context.data.member.role, { event: ["delete"] })) {
          return {
            ok: false as const,
            error: "Você não tem permissão para excluir eventos",
          }
        }

        const removed = await deleteSessionInTransaction(tx, {
          organizationId: context.data.organizationId,
          event: { id: event.id, seriesId: event.seriesId },
        })

        if (!removed.ok) {
          return { ok: false as const, error: removed.error }
        }

        return { ok: true as const, event, deleted: installment }
      }

      if (event?.canceledAt) {
        return {
          ok: false as const,
          error: "Não é possível editar parcelas de um evento cancelado",
        }
      }

      // The event groups a plan behind an event; `planId` groups one that
      // hangs off the customer alone.
      const planFilter = installment.eventId
        ? eq(eventInstallments.eventId, installment.eventId)
        : eq(eventInstallments.planId, installment.planId ?? installment.id)

      const remainingBeforeDelete = await tx
        .select()
        .from(eventInstallments)
        .where(
          and(
            planFilter,
            eq(eventInstallments.organizationId, context.data.organizationId)
          )
        )
        .orderBy(asc(eventInstallments.dueDate), asc(eventInstallments.number))
        .for("update")

      const [deleted] = await tx
        .delete(eventInstallments)
        .where(
          and(
            eq(eventInstallments.id, installment.id),
            eq(eventInstallments.organizationId, context.data.organizationId)
          )
        )
        .returning()

      if (!deleted) {
        return {
          ok: false as const,
          error: "Não foi possível excluir a parcela",
        }
      }

      const remaining = remainingBeforeDelete.filter(
        (row) => row.id !== installment.id
      )

      const now = new Date()
      const totalCount = remaining.length
      const linkedPayments =
        remaining.length === 0
          ? []
          : await tx
              .select({
                id: transactions.id,
                installmentId: transactions.installmentId,
                description: transactions.description,
              })
              .from(transactions)
              .where(
                and(
                  inArray(
                    transactions.installmentId,
                    remaining.map((row) => row.id)
                  ),
                  eq(transactions.organizationId, context.data.organizationId)
                )
              )
      const paymentByInstallmentId = new Map(
        linkedPayments.flatMap((payment) =>
          payment.installmentId ? [[payment.installmentId, payment]] : []
        )
      )

      for (const [index, row] of remaining.entries()) {
        const number = index + 1

        await tx
          .update(eventInstallments)
          .set({
            number,
            totalCount,
            updatedAt: now,
          })
          .where(
            and(
              eq(eventInstallments.id, row.id),
              eq(eventInstallments.organizationId, context.data.organizationId)
            )
          )

        const payment = paymentByInstallmentId.get(row.id)

        if (!payment) continue

        const description = renumberInstallmentPaymentDescription(
          payment.description,
          row.number,
          row.totalCount,
          number,
          totalCount
        )

        if (description === payment.description) continue

        await tx
          .update(transactions)
          .set({
            description,
            updatedAt: now,
          })
          .where(eq(transactions.id, payment.id))
      }

      return { ok: true as const, event, deleted }
    })

    if (!outcome.ok) {
      return { error: outcome.error }
    }

    await tryRecordAuditLog({
      organizationId: context.data.organizationId,
      actor,
      action: "event.installment.delete",
      entityType: "event",
      entityId: outcome.event?.id ?? outcome.deleted.id,
      entityLabel:
        outcome.event?.title ?? outcome.deleted.description ?? "Pagamento",
      previous: outcome.deleted,
      next: null,
    })

    publishRealtime({
      organizationId: context.data.organizationId,
      topics: ["events", "transactions"],
    })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível excluir a parcela" }
  }
}
