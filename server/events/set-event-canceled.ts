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
import {
  setEventCanceledSchema,
  type SetEventCanceledInput,
} from "./event-schema"
import { mapCalendarEvent } from "./map-event"
import { resolveEventCustomer } from "./resolve-event-customer"

export async function setEventCanceled(
  input: SetEventCanceledInput
): Promise<{ data: CalendarEvent } | { error: string }> {
  const result = setEventCanceledSchema.safeParse(input)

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

      if (result.data.canceled) {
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
            error: "Remova o pagamento antes de cancelar o evento",
          }
        }
      }

      const canceledAt = result.data.canceled ? new Date() : null

      const [row] = await tx
        .update(events)
        .set(
          result.data.canceled
            ? {
                canceledAt,
                waitingAt: null,
                updatedAt: new Date(),
              }
            : {
                canceledAt,
                updatedAt: new Date(),
              }
        )
        .where(
          and(
            eq(events.id, existing.id),
            eq(events.organizationId, context.data.organizationId)
          )
        )
        .returning()

      if (!row) {
        return { ok: false as const, error: "Evento não encontrado" }
      }

      await recordAuditLog(tx, {
        organizationId: context.data.organizationId,
        actor,
        action: result.data.canceled ? "event.cancel" : "event.uncancel",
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

    let customerName: string | null = null

    if (outcome.data.customerId) {
      const customer = await resolveEventCustomer(
        context.data.organizationId,
        outcome.data.customerId
      )

      if (!("error" in customer)) {
        customerName = customer.data?.name ?? null
      }
    }

    return {
      data: mapCalendarEvent({
        ...outcome.data,
        customerName,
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
