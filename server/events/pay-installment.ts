/** Internal helper. Not a "use server" module: it takes the organization and
 * a transaction handle directly and must never be reachable from the client. */
import { and, eq } from "drizzle-orm"

import { roleCan } from "@/lib/auth/role-can"
import type { db } from "@/lib/db"
import type { PaymentMethod } from "@/lib/db/schema"
import {
  categories,
  eventInstallments,
  events,
  transactions,
} from "@/lib/db/schema"

import { requireInstallmentPermission } from "./require-installment-permission"
import { resolveEventCustomer } from "./resolve-event-customer"

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

type PayInstallmentInput = {
  organizationId: string
  userId: string
  role: string
  installmentId: string
  occurredOn: string
  paymentMethod: PaymentMethod | null
  /** Overrides the installment amount when the customer paid another value. */
  amount?: string
}

export type PayInstallmentOutcome =
  | {
      ok: true
      event: typeof events.$inferSelect | undefined
      transaction: typeof transactions.$inferSelect
    }
  | { ok: false; error: string }

/**
 * Books one installment as paid inside an open transaction: locks the row,
 * checks it is still open, and writes the income. A session of a package stays
 * payable after its event is canceled, since the package was sold whole.
 */
export async function payInstallmentInTransaction(
  tx: Transaction,
  input: PayInstallmentInput
): Promise<PayInstallmentOutcome> {
  const [installment] = await tx
    .select()
    .from(eventInstallments)
    .where(
      and(
        eq(eventInstallments.id, input.installmentId),
        eq(eventInstallments.organizationId, input.organizationId)
      )
    )
    .for("update")
    .limit(1)

  if (!installment) {
    return { ok: false, error: "Parcela não encontrada" }
  }

  const denied = requireInstallmentPermission(
    installment,
    input.role,
    { transaction: ["create"] },
    "Você não tem permissão para criar transações"
  )

  if (denied) {
    return { ok: false, error: denied.error }
  }

  const [existingPayment] = await tx
    .select({ id: transactions.id })
    .from(transactions)
    .where(
      and(
        eq(transactions.installmentId, installment.id),
        eq(transactions.organizationId, input.organizationId)
      )
    )
    .limit(1)

  if (existingPayment) {
    return { ok: false, error: "Esta parcela já foi paga" }
  }

  // An installment booked straight on the customer has no event behind it.
  const [event] = installment.eventId
    ? await tx
        .select()
        .from(events)
        .where(
          and(
            eq(events.id, installment.eventId),
            eq(events.organizationId, input.organizationId)
          )
        )
        .limit(1)
    : []

  if (installment.eventId && !event) {
    return { ok: false, error: "Parcela não encontrada" }
  }

  if (event?.canceledAt && !event.seriesId) {
    return {
      ok: false,
      error: "Não é possível pagar parcelas de um evento cancelado",
    }
  }

  const [defaultCategory] = await tx
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        eq(categories.organizationId, input.organizationId),
        eq(categories.isDefault, true)
      )
    )
    .limit(1)

  // A plan booked on the customer carries the category it was created
  // with; one behind an event has none and falls back to the default.
  const categoryId = installment.categoryId ?? defaultCategory?.id

  if (!categoryId) {
    return { ok: false, error: "Não há uma categoria padrão" }
  }

  const now = new Date()
  const amount = input.amount ?? installment.amount

  if (amount !== installment.amount) {
    // Paying another value rewrites what is owed, the same money edit that
    // updateEventInstallment guards: settling stays open to a member, this does not.
    if (
      Number(amount) !== Number(installment.amount) &&
      !roleCan(input.role, { transaction: ["update"] })
    ) {
      return {
        ok: false,
        error: "Você não tem permissão para alterar o valor da parcela",
      }
    }

    const [updatedInstallment] = await tx
      .update(eventInstallments)
      .set({
        amount,
        updatedAt: now,
      })
      .where(
        and(
          eq(eventInstallments.id, installment.id),
          eq(eventInstallments.organizationId, input.organizationId)
        )
      )
      .returning()

    if (!updatedInstallment) {
      return { ok: false, error: "Não foi possível pagar a parcela" }
    }
  }

  let customerName: string | null = null
  const customer = await resolveEventCustomer(
    input.organizationId,
    event?.customerId ?? installment.customerId,
    tx
  )

  if (!("error" in customer)) {
    customerName = customer.data?.name ?? null
  }

  const label = event?.seriesId ? "Sessão" : "Pagamento"

  const [transaction] = await tx
    .insert(transactions)
    .values({
      id: crypto.randomUUID(),
      organizationId: input.organizationId,
      type: "INCOME",
      paymentMethod: input.paymentMethod,
      description: `${label} ${installment.number}/${installment.totalCount} - ${customerName ?? event?.title ?? installment.description ?? "Cliente"}`,
      occurredOn: input.occurredOn,
      amount,
      categoryId,
      eventId: event?.id ?? null,
      customerId: event ? null : installment.customerId,
      installmentId: installment.id,
      createdByUserId: input.userId,
      createdAt: now,
      updatedAt: now,
    })
    .returning()

  if (!transaction) {
    return { ok: false, error: "Não foi possível pagar a parcela" }
  }

  return { ok: true, event, transaction }
}
