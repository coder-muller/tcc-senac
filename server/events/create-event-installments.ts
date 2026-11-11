"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { isUniqueViolation } from "@/lib/db/errors"
import {
  categories,
  eventInstallments,
  events,
  transactions,
} from "@/lib/db/schema"
import type { CustomerInstallment } from "@/lib/installments"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { requireEventAccess } from "./event-access"
import { fetchCustomerInstallmentsByEvent } from "./installment-queries"
import {
  createEventInstallmentsSchema,
  type CreateEventInstallmentsInput,
} from "./installment-schema"
import { resolveEventCustomer } from "./resolve-event-customer"

export async function createEventInstallments(
  input: CreateEventInstallmentsInput
): Promise<{ data: CustomerInstallment[] } | { error: string }> {
  const result = createEventInstallmentsSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireEventAccess(
    "update",
    "Você não tem permissão para atualizar eventos"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  try {
    const outcome = await db.transaction(async (tx) => {
      const [event] = await tx
        .select()
        .from(events)
        .where(
          and(
            eq(events.id, result.data.eventId),
            eq(events.organizationId, context.data.organizationId)
          )
        )
        .for("update")
        .limit(1)

      if (!event) {
        return { ok: false as const, error: "Evento não encontrado" }
      }

      if (event.canceledAt) {
        return {
          ok: false as const,
          error: "Não é possível parcelar um evento cancelado",
        }
      }

      if (event.seriesId) {
        return {
          ok: false as const,
          error: "Uma sessão de pacote já tem a sua cobrança",
        }
      }

      const customerId = event.customerId

      if (!customerId) {
        return {
          ok: false as const,
          error: "Vincule um cliente ao evento para parcelar",
        }
      }

      const [existingInstallment] = await tx
        .select({ id: eventInstallments.id })
        .from(eventInstallments)
        .where(
          and(
            eq(eventInstallments.eventId, event.id),
            eq(eventInstallments.organizationId, context.data.organizationId)
          )
        )
        .limit(1)

      if (existingInstallment) {
        return {
          ok: false as const,
          error: "Este evento já possui um parcelamento",
        }
      }

      const [existingPayment] = await tx
        .select({ id: transactions.id })
        .from(transactions)
        .where(
          and(
            eq(transactions.eventId, event.id),
            eq(transactions.organizationId, context.data.organizationId)
          )
        )
        .limit(1)

      if (existingPayment) {
        return {
          ok: false as const,
          error: "Este evento já possui um pagamento",
        }
      }

      const now = new Date()
      const totalCount = result.data.installments.length
      const sortedInstallments = [...result.data.installments].sort(
        (left, right) => left.number - right.number
      )

      const created = await tx
        .insert(eventInstallments)
        .values(
          sortedInstallments.map((installment) => ({
            id: crypto.randomUUID(),
            organizationId: context.data.organizationId,
            eventId: event.id,
            customerId,
            number: installment.number,
            totalCount,
            dueDate: installment.dueDate,
            amount: installment.amount,
            createdAt: now,
            updatedAt: now,
          }))
        )
        .returning()

      if (created.length !== totalCount) {
        return {
          ok: false as const,
          error: "Não foi possível criar o parcelamento",
        }
      }

      if (result.data.downPayment) {
        const firstInstallment = created.find((row) => row.number === 1)

        if (!firstInstallment) {
          return {
            ok: false as const,
            error: "Não foi possível criar o parcelamento",
          }
        }

        const [defaultCategory] = await tx
          .select({ id: categories.id })
          .from(categories)
          .where(
            and(
              eq(categories.organizationId, context.data.organizationId),
              eq(categories.isDefault, true)
            )
          )
          .limit(1)

        if (!defaultCategory) {
          return { ok: false as const, error: "Não há uma categoria padrão" }
        }

        let customerName: string | null = null
        const customer = await resolveEventCustomer(
          context.data.organizationId,
          customerId,
          tx
        )

        if (!("error" in customer)) {
          customerName = customer.data?.name ?? null
        }

        const [transaction] = await tx
          .insert(transactions)
          .values({
            id: crypto.randomUUID(),
            organizationId: context.data.organizationId,
            type: "INCOME",
            paymentMethod: result.data.downPayment.paymentMethod,
            description: `Pagamento ${firstInstallment.number}/${firstInstallment.totalCount} - ${customerName ?? event.title}`,
            occurredOn: firstInstallment.dueDate,
            amount: firstInstallment.amount,
            categoryId: defaultCategory.id,
            eventId: event.id,
            installmentId: firstInstallment.id,
            createdByUserId: context.data.userId,
            createdAt: now,
            updatedAt: now,
          })
          .returning()

        if (!transaction) {
          return {
            ok: false as const,
            error: "Não foi possível criar o parcelamento",
          }
        }
      }

      return { ok: true as const, event, created }
    })

    if (!outcome.ok) {
      return { error: outcome.error }
    }

    await tryRecordAuditLog({
      organizationId: context.data.organizationId,
      actor,
      action: "event.installments.create",
      entityType: "event",
      entityId: outcome.event.id,
      entityLabel: outcome.event.title,
      previous: null,
      next: outcome.created,
    })

    publishRealtime({
      organizationId: context.data.organizationId,
      topics: ["events", "transactions"],
    })

    const data = await fetchCustomerInstallmentsByEvent(
      context.data.organizationId,
      outcome.event.id
    )

    return { data }
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Esta parcela já foi paga" }
    }

    return { error: "Não foi possível criar o parcelamento" }
  }
}
