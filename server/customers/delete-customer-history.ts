"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customerHistory } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import {
  getAuditErrorMessage,
  recordAuditLog,
} from "@/server/audit/record-audit-log"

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

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  try {
    const deleted = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(customerHistory)
        .where(
          and(
            eq(customerHistory.id, result.data.id),
            eq(customerHistory.customerId, result.data.customerId),
            eq(customerHistory.organizationId, context.data.organizationId)
          )
        )
        .for("update")
        .limit(1)

      if (!existing) {
        return null
      }

      const [removed] = await tx
        .delete(customerHistory)
        .where(
          and(
            eq(customerHistory.id, existing.id),
            eq(customerHistory.organizationId, context.data.organizationId)
          )
        )
        .returning({ id: customerHistory.id })

      if (!removed) {
        return null
      }

      await recordAuditLog(tx, {
        organizationId: context.data.organizationId,
        actor,
        action: "customer.history.delete",
        entityType: "customer_history",
        entityId: existing.id,
        entityLabel: existing.description,
        previous: existing,
        next: null,
      })

      return removed
    })

    if (!deleted) {
      return { error: "Registro não encontrado" }
    }
  } catch (error) {
    const auditError = getAuditErrorMessage(error)

    if (auditError) {
      return { error: auditError }
    }

    throw error
  }

  return { data: { success: true } }
}
