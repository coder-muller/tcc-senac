"use server"

import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  isNotNull,
  isNull,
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
import { ilikeContains } from "@/server/admin/ilike"

import { requireEventAccess } from "./event-access"
import {
  getCustomerAgendaSchema,
  type CustomerAgendaFilter,
  type CustomerAgendaSort,
  type GetCustomerAgendaInput,
} from "./event-schema"
import { mapCalendarEvent } from "./map-event"

export type CustomerAgendaPage = {
  data: CalendarEvent[]
  total: number
}

function mapAgendaEvent(
  row: Parameters<typeof mapCalendarEvent>[0]
): CalendarEvent {
  return {
    ...mapCalendarEvent(row),
    title: row.title,
  }
}

function filterClause(filter: CustomerAgendaFilter, now: Date): SQL | null {
  switch (filter) {
    case "upcoming":
      return and(gt(events.end, now), isNull(events.canceledAt)) ?? null
    case "past":
      return and(lte(events.end, now), isNull(events.canceledAt)) ?? null
    case "canceled":
      return isNotNull(events.canceledAt)
    case "all":
      return null
  }
}

/**
 * "date" reads like a calendar: what is coming next first, then the past
 * from most recent backwards. The other two are plain chronological orders.
 */
function orderClause(sort: CustomerAgendaSort, now: Date) {
  // A raw Date inside `sql` is stringified the JavaScript way, which
  // Postgres cannot parse; the comparison helpers map it, this does not.
  const cutoff = sql`${now.toISOString()}::timestamptz`

  switch (sort) {
    case "date":
      return [
        sql`case when ${events.end} > ${cutoff} then 0 else 1 end`,
        sql`case when ${events.end} > ${cutoff} then ${events.start} end asc`,
        desc(events.start),
        desc(events.id),
      ]
    case "recent":
      return [desc(events.start), desc(events.id)]
    case "oldest":
      return [asc(events.start), asc(events.id)]
  }
}

export async function getCustomerEvents(
  input: GetCustomerAgendaInput
): Promise<CustomerAgendaPage | { error: string }> {
  const result = getCustomerAgendaSchema.safeParse(input)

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

  const { customerId, filter, sort, search, page, limit } = result.data
  const organizationId = context.data.organizationId
  const now = new Date()

  const filters: SQL[] = [
    eq(events.organizationId, organizationId),
    eq(events.customerId, customerId),
  ]

  const scope = filterClause(filter, now)
  if (scope) filters.push(scope)

  if (search) {
    const searchFilter = or(
      ilikeContains(events.title, search),
      ilikeContains(events.description, search)
    )
    if (searchFilter) filters.push(searchFilter)
  }

  const where = and(...filters)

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

  try {
    const [rows, totalRows] = await Promise.all([
      db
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
        .where(where)
        .orderBy(...orderClause(sort, now))
        .limit(limit)
        .offset((page - 1) * limit),
      db.select({ total: count() }).from(events).where(where),
    ])

    return {
      data: rows.map(mapAgendaEvent),
      total: totalRows[0]?.total ?? 0,
    }
  } catch {
    return { error: "Não foi possível carregar os eventos" }
  }
}
