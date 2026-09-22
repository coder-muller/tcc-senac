"use server"

import { and, eq, isNull } from "drizzle-orm"

import type { CalendarEvent } from "@/lib/calendar"
import { db } from "@/lib/db"
import { events } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { isConfirmationsEnabled } from "@/server/organizations/is-confirmations-enabled"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { requireEventAccess } from "./event-access"
import {
  setEventConfirmedSchema,
  type SetEventConfirmedInput,
} from "./event-schema"
import { mapCalendarEvent } from "./map-event"
import { resolveEventCustomer } from "./resolve-event-customer"

export async function setEventConfirmed(
  input: SetEventConfirmedInput
): Promise<{ data: CalendarEvent } | { error: string }> {
  const result = setEventConfirmedSchema.safeParse(input)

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

  const confirmationsEnabled = await isConfirmationsEnabled(
    context.data.organizationId
  )

  if (!confirmationsEnabled) {
    return {
      error: "A confirmação de eventos está desativada para esta empresa",
    }
  }

  const [existing] = await db
    .select()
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

  if (!existing.customerId) {
    return { error: "Este evento não tem cliente para confirmar" }
  }

  // The menu hides for a canceled event, but a tab left open still has it.
  if (existing.canceledAt) {
    return { error: "Este evento está cancelado" }
  }

  const confirmedAt = result.data.confirmed ? new Date() : null

  const [row] = await db
    .update(events)
    .set({
      confirmedAt,
      confirmedBy: result.data.confirmed ? "organization" : null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(events.id, existing.id),
        eq(events.organizationId, context.data.organizationId),
        isNull(events.canceledAt)
      )
    )
    .returning()

  // The event was read a moment ago, so an empty result means the write's
  // own guard rejected it: it was canceled in between.
  if (!row) {
    return { error: "Este evento está cancelado" }
  }

  await tryRecordAuditLog({
    organizationId: context.data.organizationId,
    actor,
    action: result.data.confirmed ? "event.confirm" : "event.unconfirm",
    entityType: "event",
    entityId: row.id,
    entityLabel: row.title,
    previous: existing,
    next: row,
  })

  publishRealtime({
    organizationId: context.data.organizationId,
    topics: ["events"],
  })

  let customerName: string | null = null

  const customer = await resolveEventCustomer(
    context.data.organizationId,
    existing.customerId
  )

  if (!("error" in customer)) {
    customerName = customer.data?.name ?? null
  }

  return {
    data: mapCalendarEvent({
      ...row,
      customerName,
    }),
  }
}
