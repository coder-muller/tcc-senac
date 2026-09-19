/** Internal helpers shared by the actions that touch one session of a package.
 * Not a "use server" module: they take an open transaction and must never be
 * reachable from the client. */
import { and, asc, eq, inArray } from "drizzle-orm"

import type { db } from "@/lib/db"
import { eventInstallments, events, transactions } from "@/lib/db/schema"
import { toWallClockDateValue } from "@/lib/timezone"

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

export const SESSION_PAID_ERROR =
  "Desfaça o pagamento antes de excluir a sessão"

function sessionPrefix(number: number, total: number) {
  return `Sessão ${number}/${total}`
}

/** Keeps the rest of the label when a package is renumbered, e.g. 4/8 → 3/7. */
function renumberSessionDescription(
  description: string,
  previous: { number: number; totalCount: number },
  next: { number: number; totalCount: number }
) {
  const prefix = sessionPrefix(previous.number, previous.totalCount)

  if (!description.startsWith(prefix)) return description

  return `${sessionPrefix(next.number, next.totalCount)}${description.slice(prefix.length)}`
}

/**
 * A charge due on the session's own day follows the session to its new day;
 * a single due date set for the whole package stays put.
 */
export async function followSessionDueDate(
  tx: Transaction,
  input: {
    organizationId: string
    eventId: string
    previousStart: Date
    nextStart: Date
  }
) {
  const previousDay = toWallClockDateValue(input.previousStart)
  const nextDay = toWallClockDateValue(input.nextStart)

  if (previousDay === nextDay) return

  await tx
    .update(eventInstallments)
    .set({ dueDate: nextDay, updatedAt: new Date() })
    .where(
      and(
        eq(eventInstallments.eventId, input.eventId),
        eq(eventInstallments.organizationId, input.organizationId),
        eq(eventInstallments.dueDate, previousDay)
      )
    )
}

/**
 * Numbers the sessions of a package by start, so the remaining ones close a
 * gap ("3/8" reads as "3/7") and a moved one takes its new place. The events
 * are locked so two concurrent edits cannot leave a mixed total behind.
 */
export async function renumberSeries(
  tx: Transaction,
  input: { organizationId: string; seriesId: string }
) {
  const remaining = await tx
    .select({ id: events.id })
    .from(events)
    .where(
      and(
        eq(events.organizationId, input.organizationId),
        eq(events.seriesId, input.seriesId)
      )
    )
    .orderBy(asc(events.start), asc(events.id))
    .for("update")

  if (remaining.length === 0) return

  const eventIds = remaining.map((session) => session.id)
  const installments = await tx
    .select({
      id: eventInstallments.id,
      eventId: eventInstallments.eventId,
      number: eventInstallments.number,
      totalCount: eventInstallments.totalCount,
    })
    .from(eventInstallments)
    .where(
      and(
        eq(eventInstallments.organizationId, input.organizationId),
        inArray(eventInstallments.eventId, eventIds)
      )
    )
  const payments = await tx
    .select({
      id: transactions.id,
      installmentId: transactions.installmentId,
      description: transactions.description,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.organizationId, input.organizationId),
        inArray(transactions.eventId, eventIds)
      )
    )
  const paymentByInstallmentId = new Map(
    payments.flatMap((payment) =>
      payment.installmentId ? [[payment.installmentId, payment]] : []
    )
  )
  const now = new Date()
  const totalCount = remaining.length

  for (const [index, session] of remaining.entries()) {
    const number = index + 1

    for (const installment of installments) {
      if (installment.eventId !== session.id) continue

      if (
        installment.number !== number ||
        installment.totalCount !== totalCount
      ) {
        await tx
          .update(eventInstallments)
          .set({ number, totalCount, updatedAt: now })
          .where(eq(eventInstallments.id, installment.id))
      }

      const payment = paymentByInstallmentId.get(installment.id)

      if (!payment) continue

      const description = renumberSessionDescription(
        payment.description,
        installment,
        { number, totalCount }
      )

      if (description === payment.description) continue

      await tx
        .update(transactions)
        .set({ description, updatedAt: now })
        .where(eq(transactions.id, payment.id))
    }
  }
}

/**
 * Removes one session of a package and closes the gap. A paid session stays,
 * the same way the whole package does, so money never leaves by cascade.
 */
export async function deleteSessionInTransaction(
  tx: Transaction,
  input: {
    organizationId: string
    event: { id: string; seriesId: string }
  }
): Promise<{ ok: true } | { ok: false; error: string }> {
  const [paid] = await tx
    .select({ id: transactions.id })
    .from(transactions)
    .where(
      and(
        eq(transactions.organizationId, input.organizationId),
        eq(transactions.eventId, input.event.id)
      )
    )
    .limit(1)

  if (paid) {
    return { ok: false, error: SESSION_PAID_ERROR }
  }

  const [deleted] = await tx
    .delete(events)
    .where(
      and(
        eq(events.id, input.event.id),
        eq(events.organizationId, input.organizationId)
      )
    )
    .returning({ id: events.id })

  if (!deleted) {
    return { ok: false, error: "Evento não encontrado" }
  }

  await renumberSeries(tx, {
    organizationId: input.organizationId,
    seriesId: input.event.seriesId,
  })

  return { ok: true }
}
