"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { isUniqueViolation } from "@/lib/db/errors"
import { eventInstallments, events, transactions } from "@/lib/db/schema"
import type { CustomerInstallment } from "@/lib/installments"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { requireEventAccess } from "./event-access"
import { fetchCustomerInstallmentsByEvent } from "./installment-queries"
import {
  createEventPendingPaymentSchema,
  type CreateEventPendingPaymentInput,
} from "./installment-schema"

/**
 * Registers a payment the customer promised for a later date as a single
 * unpaid installment, so it shows up alongside real installment plans.
 */
export async function createEventPendingPayment(
  input: CreateEventPendingPaymentInput
): Promise<{ data: CustomerInstallment[] } | { error: string }> {
  const result = createEventPendingPaymentSchema.safeParse(input)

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

      if (event.canceledAt) {
        return {
          ok: false as const,
          error: "Não é possível deixar em aberto um evento cancelado",
        }
      }

      if (event.seriesId) {
        return {
          ok: false as const,
          error: "Uma sessão de pacote já tem a sua cobrança",
        }
      }

      const customerId = event.customerId

      if (!customerId) {
        return {
          ok: false as const,
          error: "Vincule um cliente ao evento para deixar em aberto",
        }
      }

      const [existingInstallment] = await tx
        .select({ id: eventInstallments.id })
        .from(eventInstallments)
        .where(
          and(
            eq(eventInstallments.eventId, event.id),
            eq(eventInstallments.organizationId, context.data.organizationId)
          )
        )
        .limit(1)

      if (existingInstallment) {
        return {
          ok: false as const,
          error: "Este evento já possui um parcelamento",
        }
      }

      const [existingPayment] = await tx
        .select({ id: transactions.id })
        .from(transactions)
        .where(
          and(
            eq(transactions.eventId, event.id),
            eq(transactions.organizationId, context.data.organizationId)
          )
        )
        .limit(1)

      if (existingPayment) {
        return {
          ok: false as const,
          error: "Este evento já possui um pagamento",
        }
      }

      const now = new Date()

      const [created] = await tx
        .insert(eventInstallments)
        .values({
          id: crypto.randomUUID(),
          organizationId: context.data.organizationId,
          eventId: event.id,
          customerId,
          number: 1,
          totalCount: 1,
          dueDate: result.data.dueDate,
          amount: result.data.amount,
          createdAt: now,
          updatedAt: now,
        })
        .returning()

      if (!created) {
        return {
          ok: false as const,
          error: "Não foi possível deixar o pagamento em aberto",
        }
      }

      return { ok: true as const, event, created }
    })

    if (!outcome.ok) {
      return { error: outcome.error }
    }

    await tryRecordAuditLog({
      organizationId: context.data.organizationId,
      actor,
      action: "event.installment.pending.create",
      entityType: "event",
      entityId: outcome.event.id,
      entityLabel: outcome.event.title,
      previous: null,
      next: outcome.created,
    })

    publishRealtime({
      organizationId: context.data.organizationId,
      topics: ["events", "transactions"],
    })

    const data = await fetchCustomerInstallmentsByEvent(
      context.data.organizationId,
      outcome.event.id
    )

    return { data }
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Este evento já possui um parcelamento" }
    }

    return { error: "Não foi possível deixar o pagamento em aberto" }
  }
}
