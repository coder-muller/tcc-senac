/** Internal query helpers. Not a "use server" module: these take an
 * organizationId directly and must never be reachable from the client. */
import {
  and,
  asc,
  count,
  desc,
  eq,
  isNotNull,
  isNull,
  or,
  sql,
  type SQL,
} from "drizzle-orm"
import { alias, unionAll, type PgColumn } from "drizzle-orm/pg-core"

import { formatSeriesLabel } from "@/lib/calendar/series"
import { APP_TIME_ZONE, toWallClock } from "@/lib/timezone"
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
  type CustomerPaymentFilter,
  type CustomerPaymentSort,
  type CustomerPaymentSource,
  type CustomerPaymentStatus,
  type CustomerPaymentTotals,
} from "@/lib/payments"
import { searchContains } from "@/server/search/search-term"

/**
 * The label the tab shows for a package, built in SQL so it can be searched:
 * "Pacote set/2026" from the first session's day in São Paulo.
 */
function seriesLabelSql(start: SQL<Date | null>) {
  const month = sql`extract(month from ${start} at time zone ${APP_TIME_ZONE})`
  const year = sql`to_char(${start} at time zone ${APP_TIME_ZONE}, 'YYYY')`

  return sql`'Pacote ' || (array['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'])[${month}::int] || '/' || ${year}`
}

function ilikeContains(column: PgColumn | SQL, value: string) {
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
  seriesId: string | null
  seriesStart: Date | string | null
}

// An alias interpolated into raw SQL renders only its name, so the subquery
// below names the table itself in `from`.
const seriesEvents = alias(events, "series_events")

/** When the package of a session starts, to name it after its month. Resolved
 *  per row (index `events_organizationId_seriesId_idx`) instead of aggregating
 *  every package of the organization. */
function seriesStartSql(organizationId: string) {
  return sql<Date | null>`(
    select min(${seriesEvents.start})
    from ${events} as ${sql.identifier("series_events")}
    where ${seriesEvents.organizationId} = ${organizationId}
      and ${seriesEvents.seriesId} = ${events.seriesId}
  )`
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

  const seriesStart = seriesStartSql(params.organizationId)

  // A session row reads as its package, so the search matches that too.
  if (params.search) {
    filters.push(
      or(
        searchContains(events.title, params.search),
        ilikeContains(seriesLabelSql(seriesStart), params.search)
      )!
    )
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
      seriesId: sql<string | null>`${events.seriesId}`.as("seriesId"),
      seriesStart: sql<Date | null>`${seriesStart}`.as("seriesStart"),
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
      seriesId: sql<string | null>`null::text`.as("seriesId"),
      seriesStart: sql<Date | null>`null::timestamptz`.as("seriesStart"),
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
    filters.push(searchContains(events.title, params.search))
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
      // A payment booked straight on the event is not one of the package's
      // sessions, so it is not named after it.
      seriesId: sql<string | null>`null::text`.as("seriesId"),
      seriesStart: sql<Date | null>`null::timestamptz`.as("seriesStart"),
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
    filters.push(searchContains(transactions.description, params.search))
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
      seriesId: sql<string | null>`null::text`.as("seriesId"),
      seriesStart: sql<Date | null>`null::timestamptz`.as("seriesStart"),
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
  const seriesStart = toDateOrNull(row.seriesStart)

  return {
    id: row.id,
    source: row.source,
    status: row.status,
    customerId: row.customerId,
    // On the customer's own tab the event title is their name; a session is
    // better named after its package.
    title:
      row.seriesId && seriesStart
        ? formatSeriesLabel(toWallClock(seriesStart))
        : row.title,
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
    seriesId: row.seriesId,
    seriesStart,
  }
}

function paymentOrder(
  sort: CustomerPaymentSort,
  payments: ReturnType<typeof customerPaymentsCte>
) {
  switch (sort) {
    case "status":
      return [
        sql`case ${payments.status} when 'overdue' then 0 when 'upcoming' then 1 else 2 end`,
        sql`case when ${payments.status} = 'paid' then ${payments.sortDate} end desc`,
        asc(payments.sortDate),
        asc(payments.number),
        asc(payments.id),
      ]
    case "recent":
      return [desc(payments.sortDate), desc(payments.number), desc(payments.id)]
    case "oldest":
      return [asc(payments.sortDate), asc(payments.number), asc(payments.id)]
  }
}

export async function listCustomerPayments({
  status,
  sort,
  page,
  limit,
  ...params
}: PaymentQueryParams & {
  status: CustomerPaymentFilter
  sort: CustomerPaymentSort
  page: number
  limit: number
}): Promise<{ data: CustomerPayment[]; total: number }> {
  const payments = customerPaymentsCte(params)
  const where = status === "all" ? undefined : eq(payments.status, status)

  // The total rides on the same scan as the page (window over the filtered
  // set), so the union is read once instead of twice.
  const rows = await db
    .with(payments)
    .select({
      id: payments.id,
      source: payments.source,
      status: payments.status,
      customerId: payments.customerId,
      title: payments.title,
      eventId: payments.eventId,
      eventStart: payments.eventStart,
      eventCanceledAt: payments.eventCanceledAt,
      number: payments.number,
      totalCount: payments.totalCount,
      dueDate: payments.dueDate,
      amount: payments.amount,
      transactionId: payments.transactionId,
      paidOn: payments.paidOn,
      paidAmount: payments.paidAmount,
      paymentMethod: payments.paymentMethod,
      sortDate: payments.sortDate,
      seriesId: payments.seriesId,
      seriesStart: payments.seriesStart,
      total: sql<number>`count(*) over ()`.mapWith(Number),
    })
    .from(payments)
    .where(where)
    .orderBy(...paymentOrder(sort, payments))
    .limit(limit)
    .offset((page - 1) * limit)

  let total = rows[0]?.total ?? 0

  // A page past the end carries no window row; only then pay for a count.
  if (rows.length === 0 && page > 1) {
    const [totalRow] = await db
      .with(payments)
      .select({ total: count() })
      .from(payments)
      .where(where)

    total = totalRow?.total ?? 0
  }

  return {
    data: rows.map(mapCustomerPayment),
    total,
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
