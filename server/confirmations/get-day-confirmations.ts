"use server"

import { and, asc, eq, gt, isNotNull, isNull, lt } from "drizzle-orm"

import { db } from "@/lib/db"
import { customers, events } from "@/lib/db/schema"
import { requireEventAccess } from "@/server/events/event-access"
import { isConfirmationsEnabled } from "@/server/organizations/is-confirmations-enabled"

import {
  getDayConfirmationsSchema,
  type DayConfirmation,
  type GetDayConfirmationsInput,
} from "./confirmation-schema"

/**
 * The confirmation list needs the customer's phone, which the calendar payload
 * deliberately does not carry: it is read here, for one day, and nowhere else.
 */
export async function getDayConfirmations(
  input: GetDayConfirmationsInput
): Promise<{ data: DayConfirmation[] } | { error: string }> {
  const result = getDayConfirmationsSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireEventAccess(
    "read",
    "Você não tem permissão para ver eventos"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const { organizationId } = context.data

  if (!(await isConfirmationsEnabled(organizationId))) {
    return { data: [] }
  }

  const rows = await db
    .select({
      eventId: events.id,
      customerName: customers.name,
      customerPhone: customers.phone,
      start: events.start,
      end: events.end,
      allDay: events.allDay,
      confirmedAt: events.confirmedAt,
      confirmationToken: events.confirmationToken,
    })
    .from(events)
    .innerJoin(customers, eq(events.customerId, customers.id))
    .where(
      and(
        eq(events.organizationId, organizationId),
        isNotNull(events.customerId),
        isNull(events.canceledAt),
        // Overlap, not start: an event that runs across the day is still on
        // it, which is how the calendar decides what a day holds.
        lt(events.start, result.data.to),
        gt(events.end, result.data.from)
      )
    )
    .orderBy(asc(events.start))

  return { data: rows }
}
