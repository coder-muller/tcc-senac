"use server"

import { and, eq } from "drizzle-orm"

import type { CalendarEvent } from "@/lib/calendar"
import { db } from "@/lib/db"
import { isUniqueViolation } from "@/lib/db/errors"
import { categories, events, transactions } from "@/lib/db/schema"

import { requireEventAccess } from "./event-access"
import {
  createEventPaymentSchema,
  type CreateEventPaymentInput,
} from "./event-payment-schema"
import { mapCalendarEvent } from "./map-event"
import { resolveEventCustomer } from "./resolve-event-customer"

export async function createEventPayment(
  input: CreateEventPaymentInput
): Promise<{ data: CalendarEvent } | { error: string }> {
  const result = createEventPaymentSchema.safeParse(input)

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

  const [event] = await db
    .select()
    .from(events)
    .where(
      and(
        eq(events.id, result.data.id),
        eq(events.organizationId, context.data.organizationId)
      )
    )
    .limit(1)

  if (!event) {
    return { error: "Evento não encontrado" }
  }

  if (event.canceledAt) {
    return {
      error: "Não é possível adicionar pagamento a um evento cancelado",
    }
  }

  const [existingPayment] = await db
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
    return { error: "Este evento já possui um pagamento" }
  }

  const [defaultCategory] = await db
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
    return { error: "Não há uma categoria padrão" }
  }

  let customerName: string | null = null

  if (event.customerId) {
    const customer = await resolveEventCustomer(
      context.data.organizationId,
      event.customerId
    )

    if (!("error" in customer)) {
      customerName = customer.data?.name ?? null
    }
  }

  const description = `Pagamento - ${customerName ?? event.title}`
  const now = new Date()

  try {
    const [transaction] = await db
      .insert(transactions)
      .values({
        id: crypto.randomUUID(),
        organizationId: context.data.organizationId,
        type: "INCOME",
        description,
        occurredOn: result.data.occurredOn,
        amount: result.data.amount,
        categoryId: defaultCategory.id,
        eventId: event.id,
        createdByUserId: context.data.userId,
        createdAt: now,
        updatedAt: now,
      })
      .returning()

    if (!transaction) {
      return { error: "Não foi possível criar o pagamento" }
    }

    return {
      data: mapCalendarEvent({
        ...event,
        customerName,
        paymentId: transaction.id,
      }),
    }
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Este evento já possui um pagamento" }
    }

    return { error: "Não foi possível criar o pagamento" }
  }
}
