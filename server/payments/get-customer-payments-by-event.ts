"use server"

import type {
  CustomerPayment,
  CustomerPaymentEventCursor,
  CustomerPaymentEventGroup,
} from "@/lib/payments"

import { requireEventAccess } from "@/server/events/event-access"

import { listCustomerPaymentsByEvent } from "./payment-queries"
import {
  getCustomerPaymentsByEventSchema,
  type GetCustomerPaymentsByEventInput,
} from "./payment-schema"

export async function getCustomerPaymentsByEvent(
  input: GetCustomerPaymentsByEventInput
): Promise<
  | {
      data: CustomerPaymentEventGroup[]
      unlinked: CustomerPayment[]
      nextCursor: CustomerPaymentEventCursor | null
    }
  | { error: string }
> {
  const result = getCustomerPaymentsByEventSchema.safeParse(input)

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
    return await listCustomerPaymentsByEvent({
      organizationId: context.data.organizationId,
      customerId: result.data.customerId,
      today: result.data.today,
      search: result.data.search,
      cursor: result.data.cursor,
    })
  } catch {
    return { error: "Não foi possível carregar os pagamentos" }
  }
}
