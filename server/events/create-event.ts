"use server"

import type { CalendarEvent } from "@/lib/calendar"
import { db } from "@/lib/db"
import { events } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { assertEventDoesNotOverlap } from "./assert-event-overlap"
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

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  const now = new Date()
  const title = customer.data?.name ?? result.data.title

  let outcome:
    | { ok: false; error: string }
    | { ok: true; data: typeof events.$inferSelect }

  try {
    outcome = await db.transaction(async (tx) => {
      const overlap = await assertEventDoesNotOverlap(tx, {
        organizationId: context.data.organizationId,
        start: result.data.start,
        end: result.data.end,
        allDay: result.data.allDay,
      })

      if (overlap) {
        return { ok: false as const, error: overlap.error }
      }

      const [created] = await tx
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

      if (!created) {
        return {
          ok: false as const,
          error: "Não foi possível criar o evento",
        }
      }

      return { ok: true as const, data: created }
    })
  } catch {
    return { error: "Não foi possível criar o evento" }
  }

  if (!outcome.ok) {
    return { error: outcome.error }
  }

  await tryRecordAuditLog({
    organizationId: context.data.organizationId,
    actor,
    action: "event.create",
    entityType: "event",
    entityId: outcome.data.id,
    entityLabel: outcome.data.title,
    previous: null,
    next: outcome.data,
  })

  publishRealtime({
    organizationId: context.data.organizationId,
    topics: ["events"],
  })

  return {
    data: mapCalendarEvent({
      ...outcome.data,
      customerName: customer.data?.name ?? null,
    }),
  }
}
