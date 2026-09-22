"use server"

import { and, eq, isNull } from "drizzle-orm"

import { db } from "@/lib/db"
import { customers, events } from "@/lib/db/schema"
import type { AuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { isConfirmationsEnabled } from "@/server/organizations/is-confirmations-enabled"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import {
  confirmEventByTokenSchema,
  type ConfirmEventByTokenData,
  type ConfirmEventByTokenInput,
} from "./confirmation-schema"

/** The client confirming from the link has no session, only the token. */
function customerActor(name: string | null, email: string | null): AuditActor {
  return {
    userId: null,
    name: name?.trim() || "Cliente",
    email: email?.trim() || "",
    role: "cliente",
    image: null,
    sessionId: null,
    ipAddress: null,
    userAgent: null,
  }
}

export async function confirmEventByToken(
  input: ConfirmEventByTokenInput
): Promise<{ data: ConfirmEventByTokenData } | { error: string }> {
  const result = confirmEventByTokenSchema.safeParse(input)

  if (!result.success) {
    return {
      error: result.error.issues[0]?.message ?? "Link inválido ou expirado",
    }
  }

  const [existing] = await db
    .select({
      event: events,
      customerName: customers.name,
      customerEmail: customers.email,
    })
    .from(events)
    .leftJoin(
      customers,
      and(
        eq(events.customerId, customers.id),
        eq(customers.organizationId, events.organizationId)
      )
    )
    .where(eq(events.confirmationToken, result.data.token))
    .limit(1)

  if (!existing) {
    return { error: "Link inválido ou expirado" }
  }

  const { event } = existing

  // A company that turned the feature off is not waiting for an answer, so
  // its links stop working rather than writing a confirmation nobody reads.
  if (!(await isConfirmationsEnabled(event.organizationId))) {
    return { error: "Link inválido ou expirado" }
  }

  if (event.canceledAt) {
    return { error: "Este horário foi cancelado" }
  }

  // Reopening the link is not a mistake: the confirmation already on record
  // answers it, and the first one keeps its time.
  if (event.confirmedAt) {
    return {
      data: {
        start: event.start,
        end: event.end,
        allDay: event.allDay,
        confirmedAt: event.confirmedAt,
      },
    }
  }

  if (event.end < new Date()) {
    return { error: "Este horário já passou" }
  }

  const confirmedAt = new Date()

  const [row] = await db
    .update(events)
    .set({
      confirmedAt,
      confirmedBy: "customer",
      updatedAt: confirmedAt,
    })
    .where(and(eq(events.id, event.id), isNull(events.confirmedAt)))
    .returning()

  // Lost the race against another tab or a second tap: the event is confirmed
  // either way, so answer with the confirmation that won.
  if (!row) {
    return {
      data: {
        start: event.start,
        end: event.end,
        allDay: event.allDay,
        confirmedAt,
      },
    }
  }

  await tryRecordAuditLog({
    organizationId: event.organizationId,
    actor: customerActor(existing.customerName, existing.customerEmail),
    action: "event.confirm",
    entityType: "event",
    entityId: row.id,
    entityLabel: row.title,
    previous: event,
    next: row,
  })

  publishRealtime({
    organizationId: event.organizationId,
    topics: ["events"],
  })

  return {
    data: {
      start: row.start,
      end: row.end,
      allDay: row.allDay,
      confirmedAt,
    },
  }
}
