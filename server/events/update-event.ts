"use server"

import { and, eq } from "drizzle-orm"

import type { CalendarEvent } from "@/lib/calendar"
import { db } from "@/lib/db"
import { events, transactions } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import {
  getAuditErrorMessage,
  recordAuditLog,
} from "@/server/audit/record-audit-log"

import { requireEventAccess } from "./event-access"
import { updateEventSchema, type UpdateEventInput } from "./event-schema"
import { mapCalendarEvent } from "./map-event"
import { resolveEventCustomer } from "./resolve-event-customer"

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

  try {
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

      if (linkedPayment) {
        return {
          ok: false as const,
          error: "Não é possível editar um evento que possui pagamento",
        }
      }

      const [row] = await tx
        .update(events)
        .set({
          customerId: customer.data?.id ?? null,
          title,
          description: result.data.description,
          start: result.data.start,
          end: result.data.end,
          allDay: result.data.allDay,
          tone: result.data.tone,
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

      await recordAuditLog(tx, {
        organizationId: context.data.organizationId,
        actor,
        action: "event.update",
        entityType: "event",
        entityId: row.id,
        entityLabel: row.title,
        previous: existing,
        next: row,
      })

      return { ok: true as const, data: row }
    })

    if (!outcome.ok) {
      return { error: outcome.error }
    }

    return {
      data: mapCalendarEvent({
        ...outcome.data,
        customerName: customer.data?.name ?? null,
      }),
    }
  } catch (error) {
    const auditError = getAuditErrorMessage(error)

    if (auditError) {
      return { error: auditError }
    }

    throw error
  }
}
