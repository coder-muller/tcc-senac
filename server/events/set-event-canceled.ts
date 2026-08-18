"use server"

import { and, eq } from "drizzle-orm"

import type { CalendarEvent } from "@/lib/calendar"
import { db } from "@/lib/db"
import { events, transactions } from "@/lib/db/schema"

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

  if (result.data.canceled) {
    const [linkedPayment] = await db
      .select({ id: transactions.id })
      .from(transactions)
      .where(
        and(
          eq(transactions.eventId, result.data.id),
          eq(transactions.organizationId, context.data.organizationId)
        )
      )
      .limit(1)

    if (linkedPayment) {
      return { error: "Remova o pagamento antes de cancelar o evento" }
    }
  }

  const canceledAt = result.data.canceled ? new Date() : null

  const [row] = await db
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
        eq(events.id, result.data.id),
        eq(events.organizationId, context.data.organizationId)
      )
    )
    .returning()

  if (!row) {
    return { error: "Evento não encontrado" }
  }

  let customerName: string | null = null

  if (row.customerId) {
    const customer = await resolveEventCustomer(
      context.data.organizationId,
      row.customerId
    )

    if (!("error" in customer)) {
      customerName = customer.data?.name ?? null
    }
  }

  return {
    data: mapCalendarEvent({
      ...row,
      customerName,
    }),
  }
}
