/** Internal query helpers. Not a "use server" module: these take an
 * organizationId directly and must never be reachable from the client. */
import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  sql,
  type SQL,
} from "drizzle-orm"
import { unionAll, type PgColumn } from "drizzle-orm/pg-core"

import { db } from "@/lib/db"
import {
  eventInstallments,
  events,
  transactions,
  type PaymentMethod,
} from "@/lib/db/schema"
import {
  customerPaymentStatuses,
  type CustomerPayment,
  type CustomerPaymentCursor,
  type CustomerPaymentEventCursor,
  type CustomerPaymentEventGroup,
  type CustomerPaymentSource,
  type CustomerPaymentStatus,
  type CustomerPaymentTotals,
} from "@/lib/payments"

import {
  CUSTOMER_PAYMENT_EVENTS_PAGE_SIZE,
  CUSTOMER_PAYMENTS_PAGE_SIZE,
} from "./payment-schema"

function ilikeContains(column: PgColumn, value: string) {
  const pattern = `%${value.replace(/[!%_]/g, "!$&")}%`
  return sql`unaccent(${column}) ilike unaccent(${pattern}) escape '!'`
}

/** Falls back to the plan description when the row names no event. */
const UNTITLED_PAYMENT = "Pagamento"

type PaymentQueryParams = {
  organizationId: string
  customerId: string
  today: string
  search?: string
}

type CustomerPaymentRow = {
  id: string
  source: CustomerPaymentSource
  status: CustomerPaymentStatus
  customerId: string
  title: string
  eventId: string | null
  eventStart: Date | null
  eventCanceledAt: Date | null
  number: number
  totalCount: number
  dueDate: string | null
  amount: string
  transactionId: string | null
  paidOn: string | null
  paidAmount: string | null
  paymentMethod: PaymentMethod | null
  sortDate: string
}

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value)
}

function toDateOrNull(value: Date | string | null): Date | null {
  if (value == null) {
    return null
  }

  return toDate(value)
}

function eventInstallmentPaymentsSelect(params: PaymentQueryParams) {
  const filters: SQL[] = [
    eq(eventInstallments.organizationId, params.organizationId),
    eq(eventInstallments.customerId, params.customerId),
    isNotNull(eventInstallments.eventId),
  ]

  if (params.search) {
    filters.push(ilikeContains(events.title, params.search))
  }

  return db
    .select({
      id: sql<string>`${eventInstallments.id}`.as("id"),
      source: sql<CustomerPaymentSource>`'installment'::text`.as("source"),
      status: sql<CustomerPaymentStatus>`
        case
          when ${transactions.id} is not null then 'paid'
          when ${eventInstallments.dueDate} < ${params.today} then 'overdue'
          else 'upcoming'
        end
      `.as("status"),
      customerId: sql<string>`${eventInstallments.customerId}`.as("customerId"),
      title: sql<string>`${events.title}`.as("title"),
      eventId: sql<string | null>`${eventInstallments.eventId}`.as("eventId"),
      eventStart: sql<Date | null>`${events.start}`.as("eventStart"),
      eventCanceledAt: sql<Date | null>`${events.canceledAt}`.as(
        "eventCanceledAt"
      ),
      number: sql<number>`${eventInstallments.number}`
        .mapWith(Number)
        .as("number"),
      totalCount: sql<number>`${eventInstallments.totalCount}`
        .mapWith(Number)
        .as("totalCount"),
      dueDate: sql<string | null>`${eventInstallments.dueDate}::date`.as(
        "dueDate"
      ),
      amount: sql<string>`${eventInstallments.amount}`.as("amount"),
      transactionId: sql<string | null>`${transactions.id}`.as("transactionId"),
      paidOn: sql<string | null>`${transactions.occurredOn}`.as("paidOn"),
      paidAmount: sql<string | null>`${transactions.amount}`.as("paidAmount"),
      paymentMethod:
        sql<PaymentMethod | null>`${transactions.paymentMethod}`.as(
          "paymentMethod"
        ),
      sortDate:
        sql<string>`coalesce(${transactions.occurredOn}, ${eventInstallments.dueDate})::date`.as(
          "sortDate"
        ),
    })
    .from(eventInstallments)
    .innerJoin(
      events,
      and(
        eq(eventInstallments.eventId, events.id),
        eq(events.organizationId, eventInstallments.organizationId)
      )
    )
    .leftJoin(
      transactions,
      and(
        eq(transactions.installmentId, eventInstallments.id),
        eq(transactions.organizationId, eventInstallments.organizationId)
      )
    )
    .where(and(...filters))
}

/** Installments of a plan booked on the customer, with no event behind it. */
function customerInstallmentPaymentsSelect(params: PaymentQueryParams) {
  const filters: SQL[] = [
    eq(eventInstallments.organizationId, params.organizationId),
    eq(eventInstallments.customerId, params.customerId),
    isNull(eventInstallments.eventId),
  ]

  if (params.search) {
    filters.push(ilikeContains(eventInstallments.description, params.search))
  }

  return db
    .select({
      id: sql<string>`${eventInstallments.id}`.as("id"),
      source: sql<CustomerPaymentSource>`'installment'::text`.as("source"),
      status: sql<CustomerPaymentStatus>`
        case
          when ${transactions.id} is not null then 'paid'
          when ${eventInstallments.dueDate} < ${params.today} then 'overdue'
          else 'upcoming'
        end
      `.as("status"),
      customerId: sql<string>`${eventInstallments.customerId}`.as("customerId"),
      title:
        sql<string>`coalesce(${eventInstallments.description}, ${UNTITLED_PAYMENT})`.as(
          "title"
        ),
      eventId: sql<string | null>`null::text`.as("eventId"),
      eventStart: sql<Date | null>`null::timestamptz`.as("eventStart"),
      eventCanceledAt: sql<Date | null>`null::timestamptz`.as(
        "eventCanceledAt"
      ),
      number: sql<number>`${eventInstallments.number}`
        .mapWith(Number)
        .as("number"),
      totalCount: sql<number>`${eventInstallments.totalCount}`
        .mapWith(Number)
        .as("totalCount"),
      dueDate: sql<string | null>`${eventInstallments.dueDate}::date`.as(
        "dueDate"
      ),
      amount: sql<string>`${eventInstallments.amount}`.as("amount"),
      transactionId: sql<string | null>`${transactions.id}`.as("transactionId"),
      paidOn: sql<string | null>`${transactions.occurredOn}`.as("paidOn"),
      paidAmount: sql<string | null>`${transactions.amount}`.as("paidAmount"),
      paymentMethod:
        sql<PaymentMethod | null>`${transactions.paymentMethod}`.as(
          "paymentMethod"
        ),
      sortDate:
        sql<string>`coalesce(${transactions.occurredOn}, ${eventInstallments.dueDate})::date`.as(
          "sortDate"
        ),
    })
    .from(eventInstallments)
    .leftJoin(
      transactions,
      and(
        eq(transactions.installmentId, eventInstallments.id),
        eq(transactions.organizationId, eventInstallments.organizationId)
      )
    )
    .where(and(...filters))
}

function eventDirectPaymentsSelect(params: PaymentQueryParams) {
  const filters: SQL[] = [
    eq(transactions.organizationId, params.organizationId),
    eq(transactions.type, "INCOME"),
    isNull(transactions.installmentId),
    isNotNull(transactions.eventId),
    eq(events.customerId, params.customerId),
    eq(events.organizationId, params.organizationId),
  ]

  if (params.search) {
    filters.push(ilikeContains(events.title, params.search))
  }

  return db
    .select({
      id: sql<string>`${transactions.id}`.as("id"),
      source: sql<CustomerPaymentSource>`'direct'::text`.as("source"),
      status: sql<CustomerPaymentStatus>`'paid'::text`.as("status"),
      customerId: sql<string>`${events.customerId}`.as("customerId"),
      title: sql<string>`${events.title}`.as("title"),
      eventId: sql<string | null>`${events.id}`.as("eventId"),
      eventStart: sql<Date | null>`${events.start}`.as("eventStart"),
      eventCanceledAt: sql<Date | null>`${events.canceledAt}`.as(
        "eventCanceledAt"
      ),
      number: sql<number>`1`.mapWith(Number).as("number"),
      totalCount: sql<number>`1`.mapWith(Number).as("totalCount"),
      dueDate: sql<string | null>`null::date`.as("dueDate"),
      amount: sql<string>`${transactions.amount}`.as("amount"),
      transactionId: sql<string | null>`${transactions.id}`.as("transactionId"),
      paidOn: sql<string | null>`${transactions.occurredOn}`.as("paidOn"),
      paidAmount: sql<string | null>`${transactions.amount}`.as("paidAmount"),
      paymentMethod:
        sql<PaymentMethod | null>`${transactions.paymentMethod}`.as(
          "paymentMethod"
        ),
      sortDate: sql<string>`${transactions.occurredOn}::date`.as("sortDate"),
    })
    .from(transactions)
    .innerJoin(
      events,
      and(
        eq(transactions.eventId, events.id),
        eq(events.organizationId, transactions.organizationId)
      )
    )
    .where(and(...filters))
}

/** A one-off payment booked straight on the customer. */
function customerDirectPaymentsSelect(params: PaymentQueryParams) {
  const filters: SQL[] = [
    eq(transactions.organizationId, params.organizationId),
    eq(transactions.type, "INCOME"),
    isNull(transactions.installmentId),
    isNull(transactions.eventId),
    eq(transactions.customerId, params.customerId),
  ]

  if (params.search) {
    filters.push(ilikeContains(transactions.description, params.search))
  }

  return db
    .select({
      id: sql<string>`${transactions.id}`.as("id"),
      source: sql<CustomerPaymentSource>`'direct'::text`.as("source"),
      status: sql<CustomerPaymentStatus>`'paid'::text`.as("status"),
      customerId: sql<string>`${transactions.customerId}`.as("customerId"),
      title: sql<string>`${transactions.description}`.as("title"),
      eventId: sql<string | null>`null::text`.as("eventId"),
      eventStart: sql<Date | null>`null::timestamptz`.as("eventStart"),
      eventCanceledAt: sql<Date | null>`null::timestamptz`.as(
        "eventCanceledAt"
      ),
      number: sql<number>`1`.mapWith(Number).as("number"),
      totalCount: sql<number>`1`.mapWith(Number).as("totalCount"),
      dueDate: sql<string | null>`null::date`.as("dueDate"),
      amount: sql<string>`${transactions.amount}`.as("amount"),
      transactionId: sql<string | null>`${transactions.id}`.as("transactionId"),
      paidOn: sql<string | null>`${transactions.occurredOn}`.as("paidOn"),
      paidAmount: sql<string | null>`${transactions.amount}`.as("paidAmount"),
      paymentMethod:
        sql<PaymentMethod | null>`${transactions.paymentMethod}`.as(
          "paymentMethod"
        ),
      sortDate: sql<string>`${transactions.occurredOn}::date`.as("sortDate"),
    })
    .from(transactions)
    .where(and(...filters))
}

function customerPaymentsCte(params: PaymentQueryParams) {
  return db
    .$with("customer_payments")
    .as(
      unionAll(
        eventInstallmentPaymentsSelect(params),
        customerInstallmentPaymentsSelect(params),
        eventDirectPaymentsSelect(params),
        customerDirectPaymentsSelect(params)
      )
    )
}

export function mapCustomerPayment(row: CustomerPaymentRow): CustomerPayment {
  return {
    id: row.id,
    source: row.source,
    status: row.status,
    customerId: row.customerId,
    title: row.title,
    eventId: row.eventId,
    eventStart: toDateOrNull(row.eventStart),
    eventCanceledAt: toDateOrNull(row.eventCanceledAt),
    number: Number(row.number),
    totalCount: Number(row.totalCount),
    dueDate: row.dueDate,
    amount: row.amount,
    transactionId: row.transactionId,
    paidOn: row.paidOn,
    paidAmount: row.paidAmount,
    paymentMethod: row.paymentMethod,
    sortDate: row.sortDate,
  }
}

export async function listCustomerPayments({
  status,
  cursor,
  pageSize = CUSTOMER_PAYMENTS_PAGE_SIZE,
  ...params
}: PaymentQueryParams & {
  status: CustomerPaymentStatus
  cursor?: CustomerPaymentCursor | null
  pageSize?: number
}): Promise<{
  data: CustomerPayment[]
  nextCursor: CustomerPaymentCursor | null
}> {
  const payments = customerPaymentsCte(params)
  const ascending = status !== "paid"
  const filters: SQL[] = [eq(payments.status, status)]

  if (cursor) {
    filters.push(
      ascending
        ? sql`(${payments.sortDate}, ${payments.id}) > (${cursor.sortDate}::date, ${cursor.id})`
        : sql`(${payments.sortDate}, ${payments.id}) < (${cursor.sortDate}::date, ${cursor.id})`
    )
  }

  const rows = await db
    .with(payments)
    .select()
    .from(payments)
    .where(and(...filters))
    .orderBy(
      ascending ? asc(payments.sortDate) : desc(payments.sortDate),
      ascending ? asc(payments.id) : desc(payments.id)
    )
    .limit(pageSize + 1)

  const hasMore = rows.length > pageSize
  const page = hasMore ? rows.slice(0, pageSize) : rows
  const last = page[page.length - 1]

  return {
    data: page.map(mapCustomerPayment),
    nextCursor:
      hasMore && last ? { sortDate: last.sortDate, id: last.id } : null,
  }
}

export async function listCustomerPaymentTotals(
  params: PaymentQueryParams
): Promise<CustomerPaymentTotals> {
  const payments = customerPaymentsCte(params)
  const rows = await db
    .with(payments)
    .select({
      status: payments.status,
      count: sql<number>`count(*)`.mapWith(Number),
      // Cast keeps the canonical "0.00" shape without a float round-trip.
      amount:
        sql<string>`coalesce(sum(coalesce(${payments.paidAmount}, ${payments.amount})), 0)::numeric(14, 2)`.as(
          "amount"
        ),
    })
    .from(payments)
    .groupBy(payments.status)

  const totals = Object.fromEntries(
    customerPaymentStatuses.map((status) => [
      status,
      { count: 0, amount: "0.00" },
    ])
  ) as CustomerPaymentTotals

  for (const row of rows) {
    totals[row.status] = {
      count: row.count,
      amount: row.amount,
    }
  }

  return totals
}

export async function listCustomerPaymentsByEvent({
  cursor,
  pageSize = CUSTOMER_PAYMENT_EVENTS_PAGE_SIZE,
  ...params
}: PaymentQueryParams & {
  cursor?: CustomerPaymentEventCursor | null
  pageSize?: number
}): Promise<{
  data: CustomerPaymentEventGroup[]
  unlinked: CustomerPayment[]
  nextCursor: CustomerPaymentEventCursor | null
}> {
  const payments = customerPaymentsCte(params)
  const eventFilters: SQL[] = [isNotNull(payments.eventId)]

  if (cursor) {
    eventFilters.push(
      sql`(${payments.eventStart}, ${payments.eventId}) < (${cursor.start}::timestamptz, ${cursor.eventId})`
    )
  }

  const eventRows = await db
    .with(payments)
    .select({
      eventId: payments.eventId,
      eventTitle: payments.title,
      eventStart: payments.eventStart,
      eventCanceledAt: payments.eventCanceledAt,
    })
    .from(payments)
    .where(and(...eventFilters))
    .groupBy(
      payments.eventId,
      payments.title,
      payments.eventStart,
      payments.eventCanceledAt
    )
    .orderBy(desc(payments.eventStart), desc(payments.eventId))
    .limit(pageSize + 1)

  const hasMore = eventRows.length > pageSize
  const page = hasMore ? eventRows.slice(0, pageSize) : eventRows
  const last = page[page.length - 1]
  const eventIds = page.flatMap((row) => (row.eventId ? [row.eventId] : []))

  // The event-less card sits after every event, so it only makes sense once
  // the last page is in hand.
  const unlinked = hasMore ? [] : await listUnlinkedCustomerPayments(params)

  if (eventIds.length === 0) {
    return { data: [], unlinked, nextCursor: null }
  }

  const paymentRows = await db
    .with(payments)
    .select()
    .from(payments)
    .where(inArray(payments.eventId, eventIds))
    .orderBy(asc(payments.number), asc(payments.sortDate))

  const paymentsByEvent = new Map<string, CustomerPayment[]>()

  for (const row of paymentRows) {
    const mapped = mapCustomerPayment(row)

    if (!mapped.eventId) continue

    const group = paymentsByEvent.get(mapped.eventId)

    if (group) {
      group.push(mapped)
    } else {
      paymentsByEvent.set(mapped.eventId, [mapped])
    }
  }

  return {
    data: page.flatMap((event) =>
      event.eventId && event.eventStart
        ? [
            {
              eventId: event.eventId,
              eventTitle: event.eventTitle,
              eventStart: toDate(event.eventStart),
              eventCanceledAt: toDateOrNull(event.eventCanceledAt),
              payments: paymentsByEvent.get(event.eventId) ?? [],
            },
          ]
        : []
    ),
    unlinked,
    nextCursor:
      hasMore && last?.eventId && last.eventStart
        ? {
            start: toDate(last.eventStart).toISOString(),
            eventId: last.eventId,
          }
        : null,
  }
}

/**
 * Every event-less payment of the customer, in one go. A customer accumulates
 * far fewer of these than events, and they carry no start to page by.
 */
async function listUnlinkedCustomerPayments(
  params: PaymentQueryParams
): Promise<CustomerPayment[]> {
  const payments = customerPaymentsCte(params)

  const rows = await db
    .with(payments)
    .select()
    .from(payments)
    .where(isNull(payments.eventId))
    .orderBy(asc(payments.sortDate), asc(payments.number), asc(payments.id))

  return rows.map(mapCustomerPayment)
}
