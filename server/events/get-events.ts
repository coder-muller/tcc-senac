"use server"

import { and, asc, eq, gt, isNull, lt, sql } from "drizzle-orm"

import type { CalendarEvent } from "@/lib/calendar"
import { db } from "@/lib/db"
import { customers, events, transactions } from "@/lib/db/schema"

import { requireEventAccess } from "./event-access"
import { getEventsSchema, type GetEventsInput } from "./event-schema"
import { eventInstallmentStats } from "./installment-stats"
import { mapCalendarEvent } from "./map-event"

export async function getEvents(
  input: GetEventsInput
): Promise<{ data: CalendarEvent[] } | { error: string }> {
  const result = getEventsSchema.safeParse(input)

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

  const { from, to } = result.data
  const { organizationId } = context.data

  const installmentStats = eventInstallmentStats()

  const rows = await db
    .select({
      id: events.id,
      title: events.title,
      start: events.start,
      end: events.end,
      allDay: events.allDay,
      tone: events.tone,
      description: events.description,
      customerId: events.customerId,
      customerName: customers.name,
      waitingAt: events.waitingAt,
      canceledAt: events.canceledAt,
      confirmationToken: events.confirmationToken,
      confirmedAt: events.confirmedAt,
      confirmedBy: events.confirmedBy,
      paymentId: transactions.id,
      installmentTotal: installmentStats.installmentTotal,
      installmentPaid: installmentStats.installmentPaid,
      installmentTotalAmount: installmentStats.installmentTotalAmount,
      installmentPaidAmount: installmentStats.installmentPaidAmount,
      seriesId: events.seriesId,
      sessionNumber: installmentStats.sessionNumber,
      sessionCount: installmentStats.sessionCount,
    })
    .from(events)
    .leftJoin(
      customers,
      and(
        eq(events.customerId, customers.id),
        eq(customers.organizationId, events.organizationId)
      )
    )
    .leftJoin(
      transactions,
      and(
        eq(events.id, transactions.eventId),
        eq(transactions.organizationId, events.organizationId),
        isNull(transactions.installmentId)
      )
    )
    .leftJoinLateral(installmentStats, sql`true`)
    .where(
      and(
        eq(events.organizationId, organizationId),
        isNull(events.canceledAt),
        lt(events.start, to),
        gt(events.end, from)
      )
    )
    .orderBy(asc(events.start), asc(events.id))

  return {
    data: rows.map(mapCalendarEvent),
  }
}
