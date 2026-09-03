/** Internal query helpers. Not a "use server" module: these take an
 * organizationId directly and must never be reachable from the client. */
import { and, asc, eq, sql } from "drizzle-orm"

import { db } from "@/lib/db"
import { eventInstallments, events, transactions } from "@/lib/db/schema"
import type { CustomerInstallment } from "@/lib/installments"

const customerInstallmentColumns = {
  id: eventInstallments.id,
  eventId: eventInstallments.eventId,
  eventTitle: sql<string>`coalesce(${events.title}, ${eventInstallments.description}, 'Pagamento')`,
  eventCanceledAt: events.canceledAt,
  customerId: eventInstallments.customerId,
  number: eventInstallments.number,
  totalCount: eventInstallments.totalCount,
  dueDate: eventInstallments.dueDate,
  amount: eventInstallments.amount,
  transactionId: transactions.id,
  paidOn: transactions.occurredOn,
  paidAmount: transactions.amount,
  paymentMethod: transactions.paymentMethod,
}

export function mapCustomerInstallment(row: {
  id: string
  eventId: string | null
  eventTitle: string
  eventCanceledAt: Date | null
  customerId: string
  number: number
  totalCount: number
  dueDate: string
  amount: string
  transactionId: string | null
  paidOn: string | null
  paidAmount: string | null
  paymentMethod: CustomerInstallment["paymentMethod"]
}): CustomerInstallment {
  return {
    id: row.id,
    eventId: row.eventId,
    eventTitle: row.eventTitle,
    eventCanceledAt: row.eventCanceledAt,
    customerId: row.customerId,
    number: row.number,
    totalCount: row.totalCount,
    dueDate: row.dueDate,
    amount: row.amount,
    transactionId: row.transactionId,
    paidOn: row.paidOn,
    paidAmount: row.paidAmount,
    paymentMethod: row.paymentMethod,
  }
}

export function customerInstallmentQuery() {
  return db
    .select(customerInstallmentColumns)
    .from(eventInstallments)
    .leftJoin(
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
}

export async function fetchCustomerInstallmentById(
  organizationId: string,
  installmentId: string
): Promise<CustomerInstallment | null> {
  const [row] = await customerInstallmentQuery()
    .where(
      and(
        eq(eventInstallments.id, installmentId),
        eq(eventInstallments.organizationId, organizationId)
      )
    )
    .limit(1)

  return row ? mapCustomerInstallment(row) : null
}

export async function fetchCustomerInstallmentsByEvent(
  organizationId: string,
  eventId: string
): Promise<CustomerInstallment[]> {
  const rows = await customerInstallmentQuery()
    .where(
      and(
        eq(eventInstallments.eventId, eventId),
        eq(eventInstallments.organizationId, organizationId)
      )
    )
    .orderBy(asc(eventInstallments.dueDate), asc(eventInstallments.number))

  return rows.map(mapCustomerInstallment)
}
