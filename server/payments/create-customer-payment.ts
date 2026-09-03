"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { categories, eventInstallments, transactions } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { requireCategoryInOrganization } from "@/server/categories/require-category-in-organization"
import { requireCustomerInOrganization } from "@/server/customers/require-customer-in-organization"
import { publishRealtime } from "@/server/realtime/publish-realtime"
import { requireTransactionAccess } from "@/server/transactions/transaction-access"

import {
  createCustomerPaymentSchema,
  type CreateCustomerPaymentInput,
} from "./customer-payment-schema"

/**
 * Books a receipt straight on a customer, with no event behind it. A settled
 * one lands in `transactions`; a promise for a later date and a plan both land
 * in `event_installments`, so the payments tab and the finances page treat
 * them exactly like the ones an event creates.
 */
export async function createCustomerPayment(
  input: CreateCustomerPaymentInput
): Promise<{ data: { success: true } } | { error: string }> {
  const result = createCustomerPaymentSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireTransactionAccess(
    "create",
    "Você não tem permissão para criar transações"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const { organizationId, userId } = context.data

  const customer = await requireCustomerInOrganization(
    result.data.customerId,
    organizationId
  )

  if ("error" in customer) {
    return { error: customer.error }
  }

  const chosenCategoryId = result.data.categoryId

  if (chosenCategoryId) {
    const category = await requireCategoryInOrganization(
      chosenCategoryId,
      organizationId
    )

    if ("error" in category) {
      return { error: category.error }
    }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  try {
    const outcome = await db.transaction(async (tx) => {
      const now = new Date()

      if (result.data.kind === "paid") {
        // A transaction always needs a category; only a plan can defer it.
        const categoryId =
          chosenCategoryId ?? (await defaultCategoryId(tx, organizationId))

        if (!categoryId) {
          return { ok: false as const, error: "Não há uma categoria padrão" }
        }

        const [created] = await tx
          .insert(transactions)
          .values({
            id: crypto.randomUUID(),
            organizationId,
            type: "INCOME",
            paymentMethod: result.data.paymentMethod,
            description: result.data.description,
            occurredOn: result.data.occurredOn,
            amount: result.data.amount,
            categoryId,
            customerId: result.data.customerId,
            createdByUserId: userId,
            createdAt: now,
            updatedAt: now,
          })
          .returning()

        if (!created) {
          return {
            ok: false as const,
            error: "Não foi possível criar o pagamento",
          }
        }

        return { ok: true as const, entityId: created.id, next: created }
      }

      const planId = crypto.randomUUID()
      const items =
        result.data.kind === "pending"
          ? [
              {
                number: 1,
                dueDate: result.data.dueDate,
                amount: result.data.amount,
              },
            ]
          : [...result.data.installments].sort(
              (left, right) => left.number - right.number
            )

      const created = await tx
        .insert(eventInstallments)
        .values(
          items.map((item) => ({
            id: crypto.randomUUID(),
            organizationId,
            eventId: null,
            planId,
            description: result.data.description,
            categoryId: chosenCategoryId,
            customerId: result.data.customerId,
            number: item.number,
            totalCount: items.length,
            dueDate: item.dueDate,
            amount: item.amount,
            createdAt: now,
            updatedAt: now,
          }))
        )
        .returning()

      if (created.length !== items.length) {
        return {
          ok: false as const,
          error: "Não foi possível criar o pagamento",
        }
      }

      return { ok: true as const, entityId: planId, next: created }
    })

    if (!outcome.ok) {
      return { error: outcome.error }
    }

    await tryRecordAuditLog({
      organizationId,
      actor,
      action: "customer.payment.create",
      entityType: "customer",
      entityId: result.data.customerId,
      entityLabel: result.data.description,
      previous: null,
      next: outcome.next,
    })

    publishRealtime({ organizationId, topics: ["events", "transactions"] })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível criar o pagamento" }
  }
}

async function defaultCategoryId(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  organizationId: string
) {
  const [category] = await tx
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        eq(categories.organizationId, organizationId),
        eq(categories.isDefault, true)
      )
    )
    .limit(1)

  return category?.id ?? null
}
