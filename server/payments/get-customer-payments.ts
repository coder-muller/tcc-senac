"use server"

import type { CustomerPayment, CustomerPaymentCursor } from "@/lib/payments"

import { requireEventAccess } from "@/server/events/event-access"

import { listCustomerPayments } from "./payment-queries"
import {
  getCustomerPaymentsSchema,
  type GetCustomerPaymentsInput,
} from "./payment-schema"

export async function getCustomerPayments(
  input: GetCustomerPaymentsInput
): Promise<
  | { data: CustomerPayment[]; nextCursor: CustomerPaymentCursor | null }
  | { error: string }
> {
  const result = getCustomerPaymentsSchema.safeParse(input)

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
    return await listCustomerPayments({
      organizationId: context.data.organizationId,
      customerId: result.data.customerId,
      today: result.data.today,
      status: result.data.status,
      search: result.data.search,
      cursor: result.data.cursor,
    })
  } catch {
    return { error: "Não foi possível carregar os pagamentos" }
  }
}
