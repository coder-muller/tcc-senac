"use server"

import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { and, eq } from "drizzle-orm"

import { roleCan } from "@/lib/auth/role-can"
import { db } from "@/lib/db"
import {
  categories,
  eventInstallments,
  events,
  transactions,
} from "@/lib/db/schema"
import { toWallClock } from "@/lib/timezone"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { isSessionsEnabled } from "@/server/organizations/is-sessions-enabled"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { assertSlotsDoNotOverlap } from "./assert-event-overlap"
import { requireEventAccess } from "./event-access"
import { resolveEventCustomer } from "./resolve-event-customer"
import {
  createEventSeriesSchema,
  type CreateEventSeriesInput,
} from "./series-schema"

/** Thrown inside the transaction so the sessions already inserted roll back. */
class SeriesCreationError extends Error {}

/**
 * Creates a package: one event per session sharing a `seriesId`, each with a
 * single installment whose number is the session's position. All or nothing,
 * so a conflicting slot leaves no half package behind.
 */
export async function createEventSeries(
  input: CreateEventSeriesInput
): Promise<{ data: { seriesId: string; count: number } } | { error: string }> {
  const result = createEventSeriesSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireEventAccess(
    "create",
    "Você não tem permissão para criar eventos"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const sessionsEnabled = await isSessionsEnabled(context.data.organizationId)

  if (!sessionsEnabled) {
    return {
      error: "Os pacotes de sessões estão desativados para esta empresa",
    }
  }

  if (
    result.data.payment &&
    !roleCan(context.data.member.role, { transaction: ["create"] })
  ) {
    return { error: "Você não tem permissão para criar transações" }
  }

  const customer = await resolveEventCustomer(
    context.data.organizationId,
    result.data.customerId
  )

  if ("error" in customer) {
    return { error: customer.error }
  }

  if (!customer.data) {
    return { error: "Cliente não encontrado" }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  const now = new Date()
  const seriesId = crypto.randomUUID()
  const sessions = [...result.data.sessions].sort(
    (a, b) => a.start.getTime() - b.start.getTime()
  )
  const total = sessions.length
  const title = customer.data.name

  let createdIds: string[]

  try {
    createdIds = await db.transaction(async (tx) => {
      const [defaultCategory] = result.data.payment
        ? await tx
            .select({ id: categories.id })
            .from(categories)
            .where(
              and(
                eq(categories.organizationId, context.data.organizationId),
                eq(categories.isDefault, true)
              )
            )
            .limit(1)
        : []

      if (result.data.payment && !defaultCategory) {
        throw new SeriesCreationError("Não há uma categoria padrão")
      }

      // One settings read and one query for every slot, instead of two per
      // session; the first conflicting session (in order) names the error.
      const overlap = await assertSlotsDoNotOverlap(tx, {
        organizationId: context.data.organizationId,
        slots: sessions,
      })

      if (overlap) {
        throw new SeriesCreationError(
          `${overlap.error.replace(/\.$/, "")}: ${format(
            toWallClock(sessions[overlap.index]!.start),
            "d 'de' MMM 'às' HH:mm",
            { locale: ptBR }
          )}.`
        )
      }

      const ids = sessions.map(() => crypto.randomUUID())

      const insertedEvents = await tx
        .insert(events)
        .values(
          sessions.map((session, index) => ({
            id: ids[index]!,
            organizationId: context.data.organizationId,
            customerId: customer.data!.id,
            seriesId,
            title,
            description: null,
            start: session.start,
            end: session.end,
            allDay: false,
            tone: "session" as const,
            createdAt: now,
            updatedAt: now,
          }))
        )
        .returning({ id: events.id })

      if (insertedEvents.length !== total) {
        throw new SeriesCreationError("Não foi possível criar o pacote")
      }

      const installmentIds = sessions.map(() => crypto.randomUUID())

      const insertedInstallments = await tx
        .insert(eventInstallments)
        .values(
          sessions.map((session, index) => ({
            id: installmentIds[index]!,
            organizationId: context.data.organizationId,
            eventId: ids[index]!,
            customerId: customer.data!.id,
            number: index + 1,
            totalCount: total,
            dueDate: session.dueDate,
            amount: result.data.amount,
            createdAt: now,
            updatedAt: now,
          }))
        )
        .returning({ id: eventInstallments.id })

      if (insertedInstallments.length !== total) {
        throw new SeriesCreationError("Não foi possível criar o pacote")
      }

      if (result.data.payment && defaultCategory) {
        const payment = result.data.payment

        const insertedTransactions = await tx
          .insert(transactions)
          .values(
            sessions.map((_, index) => ({
              id: crypto.randomUUID(),
              organizationId: context.data.organizationId,
              type: "INCOME" as const,
              paymentMethod: payment.paymentMethod,
              description: `Sessão ${index + 1}/${total} - ${title}`,
              occurredOn: payment.occurredOn,
              amount: result.data.amount,
              categoryId: defaultCategory.id,
              eventId: ids[index]!,
              installmentId: installmentIds[index]!,
              createdByUserId: context.data.userId,
              createdAt: now,
              updatedAt: now,
            }))
          )
          .returning({ id: transactions.id })

        if (insertedTransactions.length !== total) {
          throw new SeriesCreationError("Não foi possível criar o pacote")
        }
      }

      return ids
    })
  } catch (error) {
    if (error instanceof SeriesCreationError) {
      return { error: error.message }
    }

    return { error: "Não foi possível criar o pacote" }
  }

  await tryRecordAuditLog({
    organizationId: context.data.organizationId,
    actor,
    action: "event.series.create",
    entityType: "event",
    entityId: createdIds[0] ?? seriesId,
    entityLabel: title,
    previous: null,
    next: {
      seriesId,
      customerId: customer.data.id,
      sessions: total,
      amount: result.data.amount,
      paid: result.data.payment !== null,
    },
  })

  publishRealtime({
    organizationId: context.data.organizationId,
    topics: ["events", "transactions"],
  })

  return { data: { seriesId, count: total } }
}
