"use server"

import { db } from "@/lib/db"
import { isUniqueViolation } from "@/lib/db/errors"
import type { CustomerInstallment } from "@/lib/installments"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { requireEventAccess } from "./event-access"
import { fetchCustomerInstallmentById } from "./installment-queries"
import {
  payEventInstallmentSchema,
  type PayEventInstallmentInput,
} from "./installment-schema"
import { payInstallmentInTransaction } from "./pay-installment"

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
    const outcome = await db.transaction((tx) =>
      payInstallmentInTransaction(tx, {
        organizationId: context.data.organizationId,
        userId: context.data.userId,
        role: context.data.member.role,
        installmentId: result.data.id,
        occurredOn: result.data.occurredOn,
        paymentMethod: result.data.paymentMethod,
        amount: result.data.amount,
      })
    )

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
