"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { eventInstallments, events, transactions } from "@/lib/db/schema"
import type { CustomerInstallment } from "@/lib/installments"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { requireEventAccess } from "./event-access"
import { requireInstallmentPermission } from "./require-installment-permission"
import { fetchCustomerInstallmentById } from "./installment-queries"
import {
  unpayEventInstallmentSchema,
  type UnpayEventInstallmentInput,
} from "./installment-schema"

export async function unpayEventInstallment(
  input: UnpayEventInstallmentInput
): Promise<{ data: CustomerInstallment } | { error: string }> {
  const result = unpayEventInstallmentSchema.safeParse(input)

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
        .select()
        .from(transactions)
        .where(
          and(
            eq(transactions.installmentId, installment.id),
            eq(transactions.organizationId, context.data.organizationId)
          )
        )
        .for("update")
        .limit(1)

      if (!payment) {
        return { ok: false as const, error: "Esta parcela não está paga" }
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
        return {
          ok: false as const,
          error: "Não foi possível desfazer o pagamento",
        }
      }

      return {
        ok: true as const,
        event,
        installment,
        deletedPayment: deleted,
      }
    })

    if (!outcome.ok) {
      return { error: outcome.error }
    }

    await tryRecordAuditLog({
      organizationId: context.data.organizationId,
      actor,
      action: "event.installment.unpay",
      entityType: "event",
      entityId:
        outcome.event?.id ??
        outcome.installment.eventId ??
        outcome.installment.id,
      entityLabel: outcome.event?.title ?? outcome.deletedPayment.description,
      previous: outcome.deletedPayment,
      next: null,
    })

    publishRealtime({
      organizationId: context.data.organizationId,
      topics: ["events", "transactions"],
    })

    const data = await fetchCustomerInstallmentById(
      context.data.organizationId,
      result.data.id
    )

    if (!data) {
      return { error: "Não foi possível desfazer o pagamento" }
    }

    return { data }
  } catch {
    return { error: "Não foi possível desfazer o pagamento" }
  }
}
