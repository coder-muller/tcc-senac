/** Internal helper. Not a "use server" module. */
import { and, eq, sql } from "drizzle-orm"

import { db } from "@/lib/db"
import { eventInstallments, events, transactions } from "@/lib/db/schema"

/**
 * Per-event installment totals, meant for `leftJoinLateral(..., sql`true`)`.
 * Correlated by `events.id`, so only the installments of the events actually
 * returned are read (a plain grouped subquery aggregates the whole
 * organization on every call). The `group by` keeps the old shape: an event
 * with no installment yields no row, so its stats stay null after the join.
 */
export function eventInstallmentStats() {
  return db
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
    .where(
      and(
        eq(eventInstallments.eventId, events.id),
        eq(eventInstallments.organizationId, events.organizationId)
      )
    )
    .groupBy(eventInstallments.eventId)
    .as("installment_stats")
}
