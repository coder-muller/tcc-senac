"use server"

import { and, asc, eq, gt, isNull, lt, sql } from "drizzle-orm"

import type { CalendarEvent } from "@/lib/calendar"
import { db } from "@/lib/db"
import {
  customers,
  eventInstallments,
  events,
  transactions,
} from "@/lib/db/schema"

import { requireEventAccess } from "./event-access"
import { getEventsSchema, type GetEventsInput } from "./event-schema"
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

  const installmentStats = db
    .select({
      eventId: eventInstallments.eventId,
      installmentTotal: sql<number>`count(*)`
        .mapWith(Number)
        .as("installment_total"),
      installmentPaid: sql<number>`count(${transactions.id})`
        .mapWith(Number)
        .as("installment_paid"),
      installmentTotalAmount:
        sql<string>`coalesce(sum(${eventInstallments.amount}), 0)`.as(
          "installment_total_amount"
        ),
      installmentPaidAmount:
        sql<string>`coalesce(sum(${transactions.amount}), 0)`.as(
          "installment_paid_amount"
        ),
      // A session carries exactly one installment, whose number is its
      // position inside the package; read only when the event has a series.
      sessionNumber: sql<number>`min(${eventInstallments.number})`
        .mapWith(Number)
        .as("session_number"),
      sessionCount: sql<number>`min(${eventInstallments.totalCount})`
        .mapWith(Number)
        .as("session_count"),
    })
    .from(eventInstallments)
    .leftJoin(
      transactions,
      eq(transactions.installmentId, eventInstallments.id)
    )
    .where(eq(eventInstallments.organizationId, organizationId))
    .groupBy(eventInstallments.eventId)
    .as("installment_stats")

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
    .leftJoin(installmentStats, eq(installmentStats.eventId, events.id))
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
