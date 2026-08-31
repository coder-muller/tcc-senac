"use server"

import {
  and,
  asc,
  desc,
  eq,
  gt,
  isNull,
  lt,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm"

import type { CalendarEvent } from "@/lib/calendar"
import { db } from "@/lib/db"
import {
  customers,
  eventInstallments,
  events,
  transactions,
} from "@/lib/db/schema"

import { requireEventAccess } from "./event-access"
import {
  getCustomerPastEventsSchema,
  getCustomerUpcomingEventsSchema,
  type EventCursor,
  type GetCustomerPastEventsInput,
  type GetCustomerUpcomingEventsInput,
} from "./event-schema"
import { mapCalendarEvent } from "./map-event"

type AgendaPage = {
  data: CalendarEvent[]
  nextCursor: EventCursor | null
}

function mapAgendaEvent(
  row: Parameters<typeof mapCalendarEvent>[0]
): CalendarEvent {
  return {
    ...mapCalendarEvent(row),
    title: row.title,
  }
}

async function requireReadAccess() {
  return requireEventAccess("read", "Você não tem permissão para ver eventos")
}

async function listCustomerAgendaEvents({
  organizationId,
  customerId,
  cursor,
  limit,
  ended,
}: {
  organizationId: string
  customerId: string
  cursor?: EventCursor
  limit: number
  ended: boolean
}): Promise<AgendaPage> {
  const cutoff = cursor?.cutoff ?? new Date()
  const filters: SQL[] = [
    eq(events.organizationId, organizationId),
    eq(events.customerId, customerId),
    ended ? lte(events.end, cutoff) : gt(events.end, cutoff),
  ]

  if (cursor) {
    const cursorFilter = ended
      ? or(
          lt(events.start, cursor.start),
          and(eq(events.start, cursor.start), lt(events.id, cursor.id))
        )
      : or(
          gt(events.start, cursor.start),
          and(eq(events.start, cursor.start), gt(events.id, cursor.id))
        )

    if (cursorFilter) {
      filters.push(cursorFilter)
    }
  }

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
      paymentId: transactions.id,
      installmentTotal: installmentStats.installmentTotal,
      installmentPaid: installmentStats.installmentPaid,
      installmentTotalAmount: installmentStats.installmentTotalAmount,
      installmentPaidAmount: installmentStats.installmentPaidAmount,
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
    .where(and(...filters))
    .orderBy(
      ended ? desc(events.start) : asc(events.start),
      ended ? desc(events.id) : asc(events.id)
    )
    .limit(limit + 1)

  const hasMore = rows.length > limit
  const page = hasMore ? rows.slice(0, limit) : rows
  const last = page[page.length - 1]

  return {
    data: page.map(mapAgendaEvent),
    nextCursor:
      hasMore && last ? { start: last.start, id: last.id, cutoff } : null,
  }
}

export async function getCustomerUpcomingEvents(
  input: GetCustomerUpcomingEventsInput
): Promise<AgendaPage | { error: string }> {
  const result = getCustomerUpcomingEventsSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireReadAccess()

  if ("error" in context) {
    return { error: context.error }
  }

  const { customerId, cursor, limit } = result.data

  try {
    return await listCustomerAgendaEvents({
      organizationId: context.data.organizationId,
      customerId,
      cursor,
      limit,
      ended: false,
    })
  } catch {
    return { error: "Não foi possível carregar os eventos" }
  }
}

export async function getCustomerPastEvents(
  input: GetCustomerPastEventsInput
): Promise<AgendaPage | { error: string }> {
  const result = getCustomerPastEventsSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireReadAccess()

  if ("error" in context) {
    return { error: context.error }
  }

  const { customerId, cursor, limit } = result.data

  try {
    return await listCustomerAgendaEvents({
      organizationId: context.data.organizationId,
      customerId,
      cursor,
      limit,
      ended: true,
    })
  } catch {
    return { error: "Não foi possível carregar os eventos" }
  }
}
