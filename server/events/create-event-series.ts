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
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { isSessionsEnabled } from "@/server/organizations/is-sessions-enabled"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { assertEventDoesNotOverlap } from "./assert-event-overlap"
import { requireEventAccess } from "./event-access"
import { resolveEventCustomer } from "./resolve-event-customer"
import {
  createEventSeriesSchema,
  type CreateEventSeriesInput,
} from "./series-schema"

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
      error: "Os pacotes de sessões estão desativados para esta organização",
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

  const outcome = await db.transaction(async (tx) => {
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
      return { ok: false as const, error: "Não há uma categoria padrão" }
    }

    const createdIds: string[] = []

    for (const [index, session] of sessions.entries()) {
      const overlap = await assertEventDoesNotOverlap(tx, {
        organizationId: context.data.organizationId,
        start: session.start,
        end: session.end,
        allDay: false,
      })

      if (overlap) {
        return {
          ok: false as const,
          error: `${overlap.error.replace(/\.$/, "")}: ${format(
            session.start,
            "d 'de' MMM 'às' HH:mm",
            { locale: ptBR }
          )}.`,
        }
      }

      const [event] = await tx
        .insert(events)
        .values({
          id: crypto.randomUUID(),
          organizationId: context.data.organizationId,
          customerId: customer.data!.id,
          seriesId,
          title,
          description: null,
          start: session.start,
          end: session.end,
          allDay: false,
          tone: "session",
          createdAt: now,
          updatedAt: now,
        })
        .returning({ id: events.id })

      if (!event) {
        return { ok: false as const, error: "Não foi possível criar o pacote" }
      }

      const [installment] = await tx
        .insert(eventInstallments)
        .values({
          id: crypto.randomUUID(),
          organizationId: context.data.organizationId,
          eventId: event.id,
          customerId: customer.data!.id,
          number: index + 1,
          totalCount: total,
          dueDate: session.dueDate,
          amount: result.data.amount,
          createdAt: now,
          updatedAt: now,
        })
        .returning({ id: eventInstallments.id })

      if (!installment) {
        return { ok: false as const, error: "Não foi possível criar o pacote" }
      }

      if (result.data.payment && defaultCategory) {
        const [transaction] = await tx
          .insert(transactions)
          .values({
            id: crypto.randomUUID(),
            organizationId: context.data.organizationId,
            type: "INCOME",
            paymentMethod: result.data.payment.paymentMethod,
            description: `Sessão ${index + 1}/${total} - ${title}`,
            occurredOn: result.data.payment.occurredOn,
            amount: result.data.amount,
            categoryId: defaultCategory.id,
            eventId: event.id,
            installmentId: installment.id,
            createdByUserId: context.data.userId,
            createdAt: now,
            updatedAt: now,
          })
          .returning({ id: transactions.id })

        if (!transaction) {
          return {
            ok: false as const,
            error: "Não foi possível criar o pacote",
          }
        }
      }

      createdIds.push(event.id)
    }

    return { ok: true as const, createdIds }
  })

  if (!outcome.ok) {
    return { error: outcome.error }
  }

  await tryRecordAuditLog({
    organizationId: context.data.organizationId,
    actor,
    action: "event.series.create",
    entityType: "event",
    entityId: outcome.createdIds[0] ?? seriesId,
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
