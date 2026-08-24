"use server"

import { db } from "@/lib/db"
import { transactions, type Transaction } from "@/lib/db/schema"

import { requireCategoryInOrganization } from "@/server/categories/require-category-in-organization"

import { requireTransactionAccess } from "./transaction-access"
import {
  createTransactionSchema,
  type CreateTransactionInput,
} from "./transaction-schema"

export async function createTransaction(
  input: CreateTransactionInput
): Promise<{ data: Transaction } | { error: string }> {
  const result = createTransactionSchema.safeParse(input)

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

  const now = new Date()

  const [transaction] = await db
    .insert(transactions)
    .values({
      id: crypto.randomUUID(),
      organizationId: context.data.organizationId,
      type: result.data.type,
      paymentMethod: result.data.paymentMethod,
      description: result.data.description,
      occurredOn: result.data.occurredOn,
      amount: result.data.amount,
      categoryId,
      createdByUserId: context.data.userId,
      createdAt: now,
      updatedAt: now,
    })
    .returning()

  if (!transaction) {
    return { error: "Não foi possível criar a transação" }
  }

  return { data: transaction }
}
