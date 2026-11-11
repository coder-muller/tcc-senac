"use server"

import { and, eq } from "drizzle-orm"

import { roleCan } from "@/lib/auth/role-can"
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
  updateEventInstallmentSchema,
  type UpdateEventInstallmentInput,
} from "./installment-schema"

export async function updateEventInstallment(
  input: UpdateEventInstallmentInput
): Promise<{ data: CustomerInstallment } | { error: string }> {
  const result = updateEventInstallmentSchema.safeParse(input)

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
        { transaction: ["update"] },
        "Você não tem permissão para atualizar transações"
      )

      if (denied) {
        return { ok: false as const, error: denied.error }
      }

      // Settling is the agenda's job, but rewriting what is owed is a money
      // edit: it takes the transaction permission, event-backed or not.
      if (
        Number(installment.amount) !== Number(result.data.amount) &&
        !roleCan(context.data.member.role, { transaction: ["update"] })
      ) {
        return {
          ok: false as const,
          error: "Você não tem permissão para alterar o valor da parcela",
        }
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

      // A canceled session of a package is still owed, so it stays editable.
      if (event?.canceledAt && !event.seriesId) {
        return {
          ok: false as const,
          error: "Não é possível editar parcelas de um evento cancelado",
        }
      }

      const [updated] = await tx
        .update(eventInstallments)
        .set({
          dueDate: result.data.dueDate,
          amount: result.data.amount,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(eventInstallments.id, installment.id),
            eq(eventInstallments.organizationId, context.data.organizationId)
          )
        )
        .returning()

      if (!updated) {
        return {
          ok: false as const,
          error: "Não foi possível atualizar a parcela",
        }
      }

      return {
        ok: true as const,
        event,
        previous: installment,
        next: updated,
      }
    })

    if (!outcome.ok) {
      return { error: outcome.error }
    }

    await tryRecordAuditLog({
      organizationId: context.data.organizationId,
      actor,
      action: "event.installment.update",
      entityType: "event",
      entityId: outcome.event?.id ?? outcome.next.id,
      entityLabel:
        outcome.event?.title ?? outcome.next.description ?? "Pagamento",
      previous: outcome.previous,
      next: outcome.next,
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
      return { error: "Não foi possível atualizar a parcela" }
    }

    return { data }
  } catch {
    return { error: "Não foi possível atualizar a parcela" }
  }
}
