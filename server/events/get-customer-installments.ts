"use server"

import { asc, eq, and } from "drizzle-orm"

import { eventInstallments } from "@/lib/db/schema"
import type { CustomerInstallment } from "@/lib/installments"

import { requireEventAccess } from "./event-access"
import {
  getCustomerInstallmentsSchema,
  type GetCustomerInstallmentsInput,
} from "./installment-schema"
import {
  customerInstallmentQuery,
  mapCustomerInstallment,
} from "./installment-queries"

export async function getCustomerInstallments(
  input: GetCustomerInstallmentsInput
): Promise<{ data: CustomerInstallment[] } | { error: string }> {
  const result = getCustomerInstallmentsSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireEventAccess(
    "read",
    "Você não tem permissão para ver eventos"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  try {
    const rows = await customerInstallmentQuery()
      .where(
        and(
          eq(eventInstallments.customerId, result.data.customerId),
          eq(eventInstallments.organizationId, context.data.organizationId)
        )
      )
      .orderBy(asc(eventInstallments.dueDate), asc(eventInstallments.number))

    return { data: rows.map(mapCustomerInstallment) }
  } catch {
    return { error: "Não foi possível carregar as parcelas" }
  }
}
