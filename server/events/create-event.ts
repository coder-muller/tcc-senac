"use server"

import type { CalendarEvent } from "@/lib/calendar"
import { db } from "@/lib/db"
import { events } from "@/lib/db/schema"

import { requireEventAccess } from "./event-access"
import { createEventSchema, type CreateEventInput } from "./event-schema"
import { mapCalendarEvent } from "./map-event"
import { resolveEventCustomer } from "./resolve-event-customer"

export async function createEvent(
  input: CreateEventInput
): Promise<{ data: CalendarEvent } | { error: string }> {
  const result = createEventSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireEventAccess(
    "create",
    "Você não tem permissão para criar eventos"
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

  const now = new Date()
  const title = customer.data?.name ?? result.data.title

  const [row] = await db
    .insert(events)
    .values({
      id: crypto.randomUUID(),
      organizationId: context.data.organizationId,
      customerId: customer.data?.id ?? null,
      title,
      description: result.data.description,
      start: result.data.start,
      end: result.data.end,
      allDay: result.data.allDay,
      tone: result.data.tone,
      createdAt: now,
      updatedAt: now,
    })
    .returning()

  if (!row) {
    return { error: "Não foi possível criar o evento" }
  }

  return {
    data: mapCalendarEvent({
      ...row,
      customerName: customer.data?.name ?? null,
    }),
  }
}
