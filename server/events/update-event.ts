"use server"

import { and, eq } from "drizzle-orm"

import type { CalendarEvent } from "@/lib/calendar"
import { createConfirmationToken } from "@/lib/confirmations/token"
import { db } from "@/lib/db"
import { eventInstallments, events, transactions } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { assertEventDoesNotOverlap } from "./assert-event-overlap"
import { requireEventAccess } from "./event-access"
import { updateEventSchema, type UpdateEventInput } from "./event-schema"
import { mapCalendarEvent } from "./map-event"
import { resolveEventCustomer } from "./resolve-event-customer"
import { followSessionDueDate, renumberSeries } from "./series-sessions"

export async function updateEvent(
  input: UpdateEventInput
): Promise<{ data: CalendarEvent } | { error: string }> {
  const result = updateEventSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireEventAccess(
    "update",
    "Você não tem permissão para editar eventos"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const customer = await resolveEventCustomer(
    context.data.organizationId,
    result.data.customerId
  )

  if ("error" in customer) {
    return { error: customer.error }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  const title = customer.data?.name ?? result.data.title

  const outcome = await db.transaction(async (tx) => {
    const [existing] = await tx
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

    if (!existing) {
      return { ok: false as const, error: "Evento não encontrado" }
    }

    const nextCustomerId = customer.data?.id ?? null
    const changedCustomer = nextCustomerId !== existing.customerId
    const moved =
      result.data.start.getTime() !== existing.start.getTime() ||
      result.data.end.getTime() !== existing.end.getTime() ||
      result.data.allDay !== existing.allDay

    const [linkedPayment] = await tx
      .select({ id: transactions.id })
      .from(transactions)
      .where(
        and(
          eq(transactions.eventId, existing.id),
          eq(transactions.organizationId, context.data.organizationId)
        )
      )
      .limit(1)

    // Money already in carries the customer's name (or the title) on its
    // transaction, so those two stay; the event itself can still be moved
    // to another day or time, which is what people ask for.
    if (linkedPayment) {
      if (changedCustomer) {
        return {
          ok: false as const,
          error: "O cliente de um evento pago não pode mudar",
        }
      }

      if (nextCustomerId === null && title !== existing.title) {
        return {
          ok: false as const,
          error: "O título de um evento pago não pode mudar",
        }
      }
    }

    // A session was sold as part of the customer's package; the charge stays
    // with them, so the session cannot move to somebody else.
    if (existing.seriesId && changedCustomer) {
      return {
        ok: false as const,
        error: "Uma sessão de pacote não pode mudar de cliente",
      }
    }

    // Customer tabs read the customer copied onto each installment, so the
    // installments have to follow the event; one cannot be left without a
    // customer, so removing it first needs the plan gone.
    let installmentsMoved = false

    if (changedCustomer) {
      const [installment] = await tx
        .select({ id: eventInstallments.id })
        .from(eventInstallments)
        .where(
          and(
            eq(eventInstallments.eventId, existing.id),
            eq(eventInstallments.organizationId, context.data.organizationId)
          )
        )
        .limit(1)

      if (installment && !nextCustomerId) {
        return {
          ok: false as const,
          error: "Remova o parcelamento antes de tirar o cliente do evento",
        }
      }

      installmentsMoved = Boolean(installment)
    }

    const overlap = await assertEventDoesNotOverlap(tx, {
      organizationId: context.data.organizationId,
      start: result.data.start,
      end: result.data.end,
      allDay: result.data.allDay,
      excludeEventId: existing.id,
    })

    if (overlap) {
      return { ok: false as const, error: overlap.error }
    }

    const [row] = await tx
      .update(events)
      .set({
        customerId: nextCustomerId,
        title,
        description: result.data.description,
        start: result.data.start,
        end: result.data.end,
        allDay: result.data.allDay,
        tone: result.data.tone,
        // A confirmation answers one time with one person, so moving the
        // event or handing it to somebody else makes the old answer stale.
        // The handover also has to invalidate the link: it greets whoever
        // opens it by the current customer's name.
        ...(changedCustomer || moved
          ? { confirmedAt: null, confirmedBy: null }
          : {}),
        ...(changedCustomer
          ? { confirmationToken: createConfirmationToken() }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(events.id, existing.id))
      .returning()

    if (!row) {
      return {
        ok: false as const,
        error: "Não foi possível atualizar o evento",
      }
    }

    if (installmentsMoved && nextCustomerId) {
      await tx
        .update(eventInstallments)
        .set({ customerId: nextCustomerId, updatedAt: new Date() })
        .where(
          and(
            eq(eventInstallments.eventId, existing.id),
            eq(eventInstallments.organizationId, context.data.organizationId)
          )
        )
    }

    if (existing.seriesId) {
      await followSessionDueDate(tx, {
        organizationId: context.data.organizationId,
        eventId: existing.id,
        previousStart: existing.start,
        nextStart: row.start,
      })

      // Positions follow the order of the sessions, so a moved one takes
      // its new place.
      await renumberSeries(tx, {
        organizationId: context.data.organizationId,
        seriesId: existing.seriesId,
      })
    }

    return { ok: true as const, data: row, existing, installmentsMoved }
  })

  if (!outcome.ok) {
    return { error: outcome.error }
  }

  await tryRecordAuditLog({
    organizationId: context.data.organizationId,
    actor,
    action: "event.update",
    entityType: "event",
    entityId: outcome.data.id,
    entityLabel: outcome.data.title,
    previous: outcome.existing,
    next: outcome.data,
  })

  // A session stays owed after it changes, so the payment views follow.
  publishRealtime({
    organizationId: context.data.organizationId,
    topics:
      outcome.data.seriesId || outcome.installmentsMoved
        ? ["events", "transactions"]
        : ["events"],
  })

  return {
    data: mapCalendarEvent({
      ...outcome.data,
      customerName: customer.data?.name ?? null,
    }),
  }
}
