"use server"

import { and, eq, inArray } from "drizzle-orm"

import { db } from "@/lib/db"
import { eventInstallments, events, transactions } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { requireEventAccess } from "./event-access"
import {
  deleteEventInstallmentsSchema,
  type DeleteEventInstallmentsInput,
} from "./installment-schema"

export async function deleteEventInstallments(
  input: DeleteEventInstallmentsInput
): Promise<{ data: { success: true } } | { error: string }> {
  const result = deleteEventInstallmentsSchema.safeParse(input)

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
      const [event] = await tx
        .select()
        .from(events)
        .where(
          and(
            eq(events.id, result.data.eventId),
            eq(events.organizationId, context.data.organizationId)
          )
        )
        .for("update")
        .limit(1)

      if (!event) {
        return { ok: false as const, error: "Evento não encontrado" }
      }

      if (event.canceledAt && !event.seriesId) {
        return {
          ok: false as const,
          error: "Não é possível editar parcelas de um evento cancelado",
        }
      }

      // A session's charge is the package's; it leaves with the session.
      if (event.seriesId) {
        return {
          ok: false as const,
          error: "Exclua a sessão para remover a sua cobrança",
        }
      }

      const installments = await tx
        .select()
        .from(eventInstallments)
        .where(
          and(
            eq(eventInstallments.eventId, event.id),
            eq(eventInstallments.organizationId, context.data.organizationId)
          )
        )
        .for("update")

      if (installments.length === 0) {
        return {
          ok: false as const,
          error: "Este evento não possui parcelamento",
        }
      }

      const [paidInstallment] = await tx
        .select({ id: transactions.id })
        .from(transactions)
        .where(
          and(
            eq(transactions.organizationId, context.data.organizationId),
            inArray(
              transactions.installmentId,
              installments.map((installment) => installment.id)
            )
          )
        )
        .limit(1)

      if (paidInstallment) {
        return {
          ok: false as const,
          error:
            "Desfaça os pagamentos das parcelas antes de remover o parcelamento",
        }
      }

      await tx
        .delete(eventInstallments)
        .where(
          and(
            eq(eventInstallments.eventId, event.id),
            eq(eventInstallments.organizationId, context.data.organizationId)
          )
        )

      return { ok: true as const, event, deleted: installments }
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

    publishRealtime({
      organizationId: context.data.organizationId,
      topics: ["events", "transactions"],
    })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível remover o parcelamento" }
  }
}
