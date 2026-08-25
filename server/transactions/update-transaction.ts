"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { transactions, type Transaction } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import {
  getAuditErrorMessage,
  recordAuditLog,
} from "@/server/audit/record-audit-log"

import { requireCategoryInOrganization } from "@/server/categories/require-category-in-organization"

import { requireTransactionAccess } from "./transaction-access"
import { requireTransactionInOrganization } from "./require-transaction-in-organization"
import {
  updateTransactionSchema,
  type UpdateTransactionInput,
} from "./transaction-schema"

export async function updateTransaction(
  input: UpdateTransactionInput
): Promise<{ data: Transaction } | { error: string }> {
  const result = updateTransactionSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireTransactionAccess(
    "update",
    "Você não tem permissão para editar transações"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const existing = await requireTransactionInOrganization(
    result.data.id,
    context.data.organizationId
  )

  if ("error" in existing) {
    return { error: existing.error }
  }

  if (existing.data.eventId !== null) {
    return {
      error: "Esta transação está vinculada a um evento e não pode ser editada",
    }
  }

  const categoryId = result.data.categoryId

  if (categoryId) {
    const category = await requireCategoryInOrganization(
      categoryId,
      context.data.organizationId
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
    const transaction = await db.transaction(async (tx) => {
      const [previous] = await tx
        .select()
        .from(transactions)
        .where(
          and(
            eq(transactions.id, result.data.id),
            eq(transactions.organizationId, context.data.organizationId)
          )
        )
        .for("update")
        .limit(1)

      if (!previous) {
        return null
      }

      const [updated] = await tx
        .update(transactions)
        .set({
          type: result.data.type,
          paymentMethod: result.data.paymentMethod,
          description: result.data.description,
          occurredOn: result.data.occurredOn,
          amount: result.data.amount,
          categoryId,
          updatedAt: new Date(),
        })
        .where(eq(transactions.id, previous.id))
        .returning()

      if (!updated) {
        return null
      }

      await recordAuditLog(tx, {
        organizationId: context.data.organizationId,
        actor,
        action: "transaction.update",
        entityType: "transaction",
        entityId: updated.id,
        entityLabel: updated.description,
        previous,
        next: updated,
      })

      return updated
    })

    if (!transaction) {
      return { error: "Não foi possível atualizar a transação" }
    }

    return { data: transaction }
  } catch (error) {
    const auditError = getAuditErrorMessage(error)

    if (auditError) {
      return { error: auditError }
    }

    throw error
  }
}
