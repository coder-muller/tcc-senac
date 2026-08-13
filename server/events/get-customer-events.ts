"use server"

import { and, asc, count, desc, eq, gt, lte, or, sql } from "drizzle-orm"

import type { CalendarEvent } from "@/lib/calendar"
import { nextMonthStart } from "@/lib/customers/agenda"
import { db } from "@/lib/db"
import { customers, events } from "@/lib/db/schema"

import { requireEventAccess } from "./event-access"
import {
  getCustomerMonthEventsSchema,
  getCustomerPastMonthsSchema,
  getCustomerUpcomingEventsSchema,
  type CustomerPastMonth,
  type EventCursor,
  type GetCustomerMonthEventsInput,
  type GetCustomerPastMonthsInput,
  type GetCustomerUpcomingEventsInput,
} from "./event-schema"
import { mapCalendarEvent } from "./map-event"

const eventColumns = {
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

export async function getCustomerUpcomingEvents(
  input: GetCustomerUpcomingEventsInput
): Promise<
  { data: CalendarEvent[]; nextCursor: EventCursor | null } | { error: string }
> {
  const result = getCustomerUpcomingEventsSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireReadAccess()

  if ("error" in context) {
    return { error: context.error }
  }

  const { customerId, cursor, limit } = result.data
  const now = new Date()
  const filters = [
    eq(events.organizationId, context.data.organizationId),
    eq(events.customerId, customerId),
    gt(events.end, now),
  ]

  if (cursor) {
    const cursorFilter = or(
      gt(events.start, cursor.start),
      and(eq(events.start, cursor.start), gt(events.id, cursor.id))
    )

    if (cursorFilter) {
      filters.push(cursorFilter)
    }
  }

  const rows = await db
    .select(eventColumns)
    .from(events)
    .leftJoin(
      customers,
      and(
        eq(events.customerId, customers.id),
        eq(customers.organizationId, events.organizationId)
      )
    )
    .where(and(...filters))
    .orderBy(asc(events.start), asc(events.id))
    .limit(limit + 1)

  const hasMore = rows.length > limit
  const page = hasMore ? rows.slice(0, limit) : rows
  const last = page[page.length - 1]

  return {
    data: page.map(mapAgendaEvent),
    nextCursor: hasMore && last ? { start: last.start, id: last.id } : null,
  }
}

export async function getCustomerPastMonths(
  input: GetCustomerPastMonthsInput
): Promise<{ data: CustomerPastMonth[] } | { error: string }> {
  const result = getCustomerPastMonthsSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireReadAccess()

  if ("error" in context) {
    return { error: context.error }
  }

  const { customerId, timeZone } = result.data
  const monthExpr = sql<string>`to_char(date_trunc('month', ${events.start} AT TIME ZONE (${timeZone}::text)), 'YYYY-MM')`

  try {
    const rows = await db
      .select({
        month: monthExpr.as("month"),
        count: count(),
      })
      .from(events)
      .where(
        and(
          eq(events.organizationId, context.data.organizationId),
          eq(events.customerId, customerId),
          lte(events.end, new Date())
        )
      )
      .groupBy(sql`1`)
      .orderBy(sql`1 desc`)

    return {
      data: rows.map((row) => ({
        month: row.month,
        count: Number(row.count),
      })),
    }
  } catch {
    return { error: "Não foi possível carregar os eventos" }
  }
}

export async function getCustomerMonthEvents(
  input: GetCustomerMonthEventsInput
): Promise<{ data: CalendarEvent[] } | { error: string }> {
  const result = getCustomerMonthEventsSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireReadAccess()

  if ("error" in context) {
    return { error: context.error }
  }

  const { customerId, month, timeZone } = result.data
  const monthStart = `${month}-01`
  const monthEnd = nextMonthStart(month)
  const now = new Date()

  try {
    const rows = await db
      .select(eventColumns)
      .from(events)
      .leftJoin(
        customers,
        and(
          eq(events.customerId, customers.id),
          eq(customers.organizationId, events.organizationId)
        )
      )
      .where(
        and(
          eq(events.organizationId, context.data.organizationId),
          eq(events.customerId, customerId),
          lte(events.end, now),
          sql`${events.start} >= (${monthStart}::timestamp AT TIME ZONE (${timeZone}::text))`,
          sql`${events.start} < (${monthEnd}::timestamp AT TIME ZONE (${timeZone}::text))`
        )
      )
      .orderBy(desc(events.start), desc(events.id))

    return {
      data: rows.map(mapAgendaEvent),
    }
  } catch {
    return { error: "Não foi possível carregar os eventos" }
  }
}
