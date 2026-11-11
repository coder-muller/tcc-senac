"use server"

import { and, eq } from "drizzle-orm"

import {
  eventConfirmationSources,
  type EventConfirmationSource,
} from "@/lib/calendar"
import { db } from "@/lib/db"
import { customers, events } from "@/lib/db/schema"
import { isConfirmationsEnabled } from "@/server/organizations/is-confirmations-enabled"
import { getOrganizationAccess } from "@/server/verification/get-organization-access"

import {
  confirmationTokenSchema,
  type PublicConfirmationEvent,
} from "./confirmation-schema"

function customerFirstName(name: string | null): string | null {
  const first = name?.trim().split(/\s+/)[0]

  return first || null
}

function toConfirmedBy(value: string | null): EventConfirmationSource | null {
  if ((eventConfirmationSources as readonly string[]).includes(value ?? "")) {
    return value as EventConfirmationSource
  }

  return null
}

export async function getEventByConfirmationToken(
  token: string
): Promise<{ data: PublicConfirmationEvent } | { error: string }> {
  const result = confirmationTokenSchema.safeParse(token)

  if (!result.success) {
    return {
      error: result.error.issues[0]?.message ?? "Link inválido ou expirado",
    }
  }

  const [row] = await db
    .select({
      eventId: events.id,
      organizationId: events.organizationId,
      customerName: customers.name,
      start: events.start,
      end: events.end,
      allDay: events.allDay,
      confirmedAt: events.confirmedAt,
      confirmedBy: events.confirmedBy,
      canceledAt: events.canceledAt,
    })
    .from(events)
    .leftJoin(
      customers,
      and(
        eq(events.customerId, customers.id),
        eq(customers.organizationId, events.organizationId)
      )
    )
    .where(eq(events.confirmationToken, result.data))
    .limit(1)

  if (!row) {
    return { error: "Link inválido ou expirado" }
  }

  // A company that turned the feature off is not waiting for an answer, so
  // its links stop working rather than showing a time nobody asked about.
  if (!(await isConfirmationsEnabled(row.organizationId))) {
    return { error: "Link inválido ou expirado" }
  }

  // A blocked organization (unverified owner after the trial) cannot act, so
  // its public links stop working too, same as the feature being off.
  const access = await getOrganizationAccess(row.organizationId)

  if (access.status === "blocked") {
    return { error: "Link inválido ou expirado" }
  }

  return {
    data: {
      eventId: row.eventId,
      customerFirstName: customerFirstName(row.customerName),
      start: row.start,
      end: row.end,
      allDay: row.allDay,
      confirmedAt: row.confirmedAt,
      confirmedBy: toConfirmedBy(row.confirmedBy),
      canceledAt: row.canceledAt,
    },
  }
}
