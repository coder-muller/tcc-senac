"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerHistory } from "@/lib/db/schema"

import { requireCustomerAccess } from "./customer-access"
import {
  deleteCustomerHistorySchema,
  type DeleteCustomerHistoryInput,
} from "./customer-history-schema"

export async function deleteCustomerHistory(
  input: DeleteCustomerHistoryInput
): Promise<{ data: { success: true } } | { error: string }> {
  const result = deleteCustomerHistorySchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Registro inválido" }
  }

  const context = await requireCustomerAccess(
    "delete",
    "Você não tem permissão para excluir registros"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const [deleted] = await db
    .delete(customerHistory)
    .where(
      and(
        eq(customerHistory.id, result.data.id),
        eq(customerHistory.customerId, result.data.customerId),
        eq(customerHistory.organizationId, context.data.organizationId)
      )
    )
    .returning({ id: customerHistory.id })

  if (!deleted) {
    return { error: "Registro não encontrado" }
  }

  return { data: { success: true } }
}
