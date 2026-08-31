"use server"

import { and, asc, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { eventInstallments, events, transactions } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"

import { requireEventAccess } from "./event-access"
import {
  deleteEventInstallmentSchema,
  type DeleteEventInstallmentInput,
} from "./installment-schema"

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

      const [event] = await tx
        .select()
        .from(events)
        .where(
          and(
            eq(events.id, installment.eventId),
            eq(events.organizationId, context.data.organizationId)
          )
        )
        .limit(1)

      if (!event) {
        return { ok: false as const, error: "Parcela não encontrada" }
      }

      if (event.canceledAt) {
        return {
          ok: false as const,
          error: "Não é possível editar parcelas de um evento cancelado",
        }
      }

      const remainingBeforeDelete = await tx
        .select()
        .from(eventInstallments)
        .where(
          and(
            eq(eventInstallments.eventId, installment.eventId),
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

      for (const [index, row] of remaining.entries()) {
        await tx
          .update(eventInstallments)
          .set({
            number: index + 1,
            totalCount,
            updatedAt: now,
          })
          .where(
            and(
              eq(eventInstallments.id, row.id),
              eq(eventInstallments.organizationId, context.data.organizationId)
            )
          )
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
      entityId: outcome.event.id,
      entityLabel: outcome.event.title,
      previous: outcome.deleted,
      next: null,
    })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível excluir a parcela" }
  }
}
