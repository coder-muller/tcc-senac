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
import { requireInstallmentPermission } from "./require-installment-permission"
import { fetchCustomerInstallmentById } from "./installment-queries"
import {
  payEventInstallmentSchema,
  type PayEventInstallmentInput,
} from "./installment-schema"
import { resolveEventCustomer } from "./resolve-event-customer"

export async function payEventInstallment(
  input: PayEventInstallmentInput
): Promise<{ data: CustomerInstallment } | { error: string }> {
  const result = payEventInstallmentSchema.safeParse(input)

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
      const [installment] = await tx
        .select()
        .from(eventInstallments)
        .where(
          and(
            eq(eventInstallments.id, result.data.id),
            eq(eventInstallments.organizationId, context.data.organizationId)
          )
        )
        .for("update")
        .limit(1)

      if (!installment) {
        return { ok: false as const, error: "Parcela não encontrada" }
      }

      const denied = requireInstallmentPermission(
        installment,
        context.data.member.role,
        { transaction: ["create"] },
        "Você não tem permissão para criar transações"
      )

      if (denied) {
        return { ok: false as const, error: denied.error }
      }

      const [existingPayment] = await tx
        .select({ id: transactions.id })
        .from(transactions)
        .where(
          and(
            eq(transactions.installmentId, installment.id),
            eq(transactions.organizationId, context.data.organizationId)
          )
        )
        .limit(1)

      if (existingPayment) {
        return { ok: false as const, error: "Esta parcela já foi paga" }
      }

      // An installment booked straight on the customer has no event behind it.
      const [event] = installment.eventId
        ? await tx
            .select()
            .from(events)
            .where(
              and(
                eq(events.id, installment.eventId),
                eq(events.organizationId, context.data.organizationId)
              )
            )
            .limit(1)
        : []

      if (installment.eventId && !event) {
        return { ok: false as const, error: "Parcela não encontrada" }
      }

      if (event?.canceledAt) {
        return {
          ok: false as const,
          error: "Não é possível pagar parcelas de um evento cancelado",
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

      // A plan booked on the customer carries the category it was created
      // with; one behind an event has none and falls back to the default.
      const categoryId = installment.categoryId ?? defaultCategory?.id

      if (!categoryId) {
        return { ok: false as const, error: "Não há uma categoria padrão" }
      }

      const now = new Date()

      if (result.data.amount !== installment.amount) {
        const [updatedInstallment] = await tx
          .update(eventInstallments)
          .set({
            amount: result.data.amount,
            updatedAt: now,
          })
          .where(
            and(
              eq(eventInstallments.id, installment.id),
              eq(eventInstallments.organizationId, context.data.organizationId)
            )
          )
          .returning()

        if (!updatedInstallment) {
          return {
            ok: false as const,
            error: "Não foi possível pagar a parcela",
          }
        }
      }

      let customerName: string | null = null
      const customer = await resolveEventCustomer(
        context.data.organizationId,
        event?.customerId ?? installment.customerId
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
          paymentMethod: result.data.paymentMethod,
          description: `Pagamento ${installment.number}/${installment.totalCount} - ${customerName ?? event?.title ?? installment.description ?? "Cliente"}`,
          occurredOn: result.data.occurredOn,
          amount: result.data.amount,
          categoryId,
          eventId: event?.id ?? null,
          customerId: event ? null : installment.customerId,
          installmentId: installment.id,
          createdByUserId: context.data.userId,
          createdAt: now,
          updatedAt: now,
        })
        .returning()

      if (!transaction) {
        return {
          ok: false as const,
          error: "Não foi possível pagar a parcela",
        }
      }

      return { ok: true as const, event, transaction }
    })

    if (!outcome.ok) {
      return { error: outcome.error }
    }

    await tryRecordAuditLog({
      organizationId: context.data.organizationId,
      actor,
      action: "event.installment.pay",
      entityType: "event",
      entityId: outcome.event?.id ?? outcome.transaction.id,
      entityLabel: outcome.event?.title ?? outcome.transaction.description,
      previous: null,
      next: outcome.transaction,
    })

    publishRealtime({
      organizationId: context.data.organizationId,
      topics: ["events", "transactions"],
    })

    const data = await fetchCustomerInstallmentById(
      context.data.organizationId,
      result.data.id
    )

    if (!data) {
      return { error: "Não foi possível pagar a parcela" }
    }

    return { data }
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Esta parcela já foi paga" }
    }

    return { error: "Não foi possível pagar a parcela" }
  }
}
