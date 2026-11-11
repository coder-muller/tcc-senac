"use server"

import { and, eq, isNull } from "drizzle-orm"

import { db } from "@/lib/db"
import { customers, events } from "@/lib/db/schema"
import type { AuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { isConfirmationsEnabled } from "@/server/organizations/is-confirmations-enabled"
import { publishRealtime } from "@/server/realtime/publish-realtime"
import { getOrganizationAccess } from "@/server/verification/get-organization-access"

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

  // A blocked organization (unverified owner after the trial) cannot act, so
  // its public links stop working too, same as the feature being off.
  const access = await getOrganizationAccess(event.organizationId)

  if (access.status === "blocked") {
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
    // Cancellation was read a moment ago; the write itself has to hold both
    // conditions, or a cancel landing in between would be overwritten.
    .where(
      and(
        eq(events.id, event.id),
        isNull(events.confirmedAt),
        isNull(events.canceledAt)
      )
    )
    .returning()

  // The write found the event already answered or already canceled, so read
  // back which one it was instead of guessing.
  if (!row) {
    const [current] = await db
      .select({
        start: events.start,
        end: events.end,
        allDay: events.allDay,
        confirmedAt: events.confirmedAt,
        canceledAt: events.canceledAt,
      })
      .from(events)
      .where(eq(events.id, event.id))
      .limit(1)

    if (current?.canceledAt) {
      return { error: "Este horário foi cancelado" }
    }

    if (!current?.confirmedAt) {
      return { error: "Não foi possível confirmar o horário" }
    }

    // Another tab or a second tap got there first; its answer is the one
    // on record.
    return {
      data: {
        start: current.start,
        end: current.end,
        allDay: current.allDay,
        confirmedAt: current.confirmedAt,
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
