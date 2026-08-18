"use server"

import { and, eq } from "drizzle-orm"

import type { CalendarEvent } from "@/lib/calendar"
import { db } from "@/lib/db"
import { events, transactions } from "@/lib/db/schema"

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

  const [existing] = await db
    .select({ id: events.id })
    .from(events)
    .where(
      and(
        eq(events.id, result.data.id),
        eq(events.organizationId, context.data.organizationId)
      )
    )
    .limit(1)

  if (!existing) {
    return { error: "Evento não encontrado" }
  }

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
    return { error: "Não é possível editar um evento que possui pagamento" }
  }

  const customer = await resolveEventCustomer(
    context.data.organizationId,
    result.data.customerId
  )

  if ("error" in customer) {
    return { error: customer.error }
  }

  const title = customer.data?.name ?? result.data.title

  const [row] = await db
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
    .where(eq(events.id, result.data.id))
    .returning()

  if (!row) {
    return { error: "Não foi possível atualizar o evento" }
  }

  return {
    data: mapCalendarEvent({
      ...row,
      customerName: customer.data?.name ?? null,
    }),
  }
}
