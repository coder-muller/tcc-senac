"use server"

import { and, eq } from "drizzle-orm"

import type { CalendarEvent } from "@/lib/calendar"
import { db } from "@/lib/db"
import { events } from "@/lib/db/schema"
import { isWaitingEnabled } from "@/server/organizations/is-waiting-enabled"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { requireEventAccess } from "./event-access"
import {
  setEventWaitingSchema,
  type SetEventWaitingInput,
} from "./event-schema"
import { mapCalendarEvent } from "./map-event"
import { resolveEventCustomer } from "./resolve-event-customer"

export async function setEventWaiting(
  input: SetEventWaitingInput
): Promise<{ data: CalendarEvent } | { error: string }> {
  const result = setEventWaitingSchema.safeParse(input)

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

  const waitingEnabled = await isWaitingEnabled(context.data.organizationId)

  if (!waitingEnabled) {
    return { error: "A fila de espera está desativada para esta organização" }
  }

  const waitingAt = result.data.waiting ? new Date() : null

  const [row] = await db
    .update(events)
    .set({
      waitingAt,
      updatedAt: new Date(),
    })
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

  publishRealtime({
    organizationId: context.data.organizationId,
    topics: ["events"],
  })

  return {
    data: mapCalendarEvent({
      ...row,
      customerName,
    }),
  }
}
