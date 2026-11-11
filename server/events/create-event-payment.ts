"use server"

import { and, eq, isNull } from "drizzle-orm"

import type { CalendarEvent } from "@/lib/calendar"
import { db } from "@/lib/db"
import { isUniqueViolation } from "@/lib/db/errors"
import {
  categories,
  eventInstallments,
  events,
  transactions,
} from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { requireEventAccess } from "./event-access"
import {
  createEventPaymentSchema,
  type CreateEventPaymentInput,
} from "./event-payment-schema"
import { mapCalendarEvent } from "./map-event"
import { resolveEventCustomer } from "./resolve-event-customer"

export async function createEventPayment(
  input: CreateEventPaymentInput
): Promise<{ data: CalendarEvent } | { error: string }> {
  const result = createEventPaymentSchema.safeParse(input)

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
            eq(events.id, result.data.id),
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
          error: "Não é possível adicionar pagamento a um evento cancelado",
        }
      }

      if (event.seriesId) {
        return {
          ok: false as const,
          error: "Uma sessão de pacote já tem a sua cobrança",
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
            eq(transactions.organizationId, context.data.organizationId),
            isNull(transactions.installmentId)
          )
        )
        .limit(1)

      if (existingPayment) {
        return {
          ok: false as const,
          error: "Este evento já possui um pagamento",
        }
      }

      const [defaultCategory] = await tx
        .select({ id: categories.id })
        .from(categories)
        .where(
          and(
            eq(categories.organizationId, context.data.organizationId),
            eq(categories.isDefault, true)
          )
        )
        .limit(1)

      if (!defaultCategory) {
        return { ok: false as const, error: "Não há uma categoria padrão" }
      }

      let customerName: string | null = null

      if (event.customerId) {
        const customer = await resolveEventCustomer(
          context.data.organizationId,
          event.customerId,
          tx
        )

        if (!("error" in customer)) {
          customerName = customer.data?.name ?? null
        }
      }

      const description = `Pagamento - ${customerName ?? event.title}`
      const now = new Date()

      const [transaction] = await tx
        .insert(transactions)
        .values({
          id: crypto.randomUUID(),
          organizationId: context.data.organizationId,
          type: "INCOME",
          paymentMethod: result.data.paymentMethod,
          description,
          occurredOn: result.data.occurredOn,
          amount: result.data.amount,
          categoryId: defaultCategory.id,
          eventId: event.id,
          createdByUserId: context.data.userId,
          createdAt: now,
          updatedAt: now,
        })
        .returning()

      if (!transaction) {
        return {
          ok: false as const,
          error: "Não foi possível criar o pagamento",
        }
      }

      return {
        ok: true as const,
        event,
        transaction,
        customerName,
      }
    })

    if (!outcome.ok) {
      return { error: outcome.error }
    }

    await tryRecordAuditLog({
      organizationId: context.data.organizationId,
      actor,
      action: "event.payment.create",
      entityType: "event",
      entityId: outcome.event.id,
      entityLabel: outcome.event.title,
      previous: null,
      next: outcome.transaction,
    })

    publishRealtime({
      organizationId: context.data.organizationId,
      topics: ["events", "transactions"],
    })

    return {
      data: mapCalendarEvent({
        ...outcome.event,
        customerName: outcome.customerName,
        paymentId: outcome.transaction.id,
      }),
    }
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Este evento já possui um pagamento" }
    }

    return { error: "Não foi possível criar o pagamento" }
  }
}
