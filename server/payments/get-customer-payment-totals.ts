"use server"

import type { CustomerPaymentTotals } from "@/lib/payments"

import { requireEventAccess } from "@/server/events/event-access"

import { listCustomerPaymentTotals } from "./payment-queries"
import {
  getCustomerPaymentTotalsSchema,
  type GetCustomerPaymentTotalsInput,
} from "./payment-schema"

export async function getCustomerPaymentTotals(
  input: GetCustomerPaymentTotalsInput
): Promise<{ data: CustomerPaymentTotals } | { error: string }> {
  const result = getCustomerPaymentTotalsSchema.safeParse(input)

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
    const data = await listCustomerPaymentTotals({
      organizationId: context.data.organizationId,
      customerId: result.data.customerId,
      today: result.data.today,
      search: result.data.search,
    })

    return { data }
  } catch {
    return { error: "Não foi possível carregar os totais" }
  }
}
