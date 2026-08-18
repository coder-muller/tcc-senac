"use server"

import { and, asc, count, desc, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { categories, transactions } from "@/lib/db/schema"

import { requireCategoryAccess } from "./category-access"
import { categoryIdSchema } from "./category-schema"

export async function deleteCategory(input: {
  id: string
}): Promise<{ data: { success: true } } | { error: string }> {
  const result = categoryIdSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Categoria inválida" }
  }

  const context = await requireCategoryAccess(
    "delete",
    "Você não tem permissão para excluir categorias"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  try {
    const outcome = await db.transaction(async (tx) => {
      const orgCategories = await tx
        .select({
          id: categories.id,
          isDefault: categories.isDefault,
        })
        .from(categories)
        .where(eq(categories.organizationId, context.data.organizationId))
        .orderBy(
          desc(categories.isDefault),
          asc(categories.name),
          desc(categories.createdAt),
          desc(categories.id)
        )
        .for("update")

      const category = orgCategories.find((item) => item.id === result.data.id)

      if (!category) {
        return { found: false as const }
      }

      if (orgCategories.length === 1) {
        return { found: true as const, isLast: true as const }
      }

      const [linked] = await tx
        .select({ total: count() })
        .from(transactions)
        .where(
          and(
            eq(transactions.categoryId, category.id),
            eq(transactions.organizationId, context.data.organizationId)
          )
        )

      const transactionCount = linked?.total ?? 0

      if (transactionCount > 0) {
        return {
          found: true as const,
          isLast: false as const,
          hasTransactions: true as const,
          transactionCount,
        }
      }

      const [deleted] = await tx
        .delete(categories)
        .where(
          and(
            eq(categories.id, category.id),
            eq(categories.organizationId, context.data.organizationId)
          )
        )
        .returning({ id: categories.id })

      if (!deleted) {
        return { found: false as const }
      }

      if (category.isDefault) {
        const replacement = orgCategories.find(
          (item) => item.id !== category.id
        )

        if (replacement) {
          await tx
            .update(categories)
            .set({ isDefault: true, updatedAt: new Date() })
            .where(
              and(
                eq(categories.id, replacement.id),
                eq(categories.organizationId, context.data.organizationId)
              )
            )
        }
      }

      return {
        found: true as const,
        isLast: false as const,
        hasTransactions: false as const,
        transactionCount: 0,
      }
    })

    if (!outcome.found) {
      return { error: "Categoria não encontrada" }
    }

    if (outcome.isLast) {
      return {
        error:
          "Não é possível excluir a última categoria. Cadastre outra antes de excluir.",
      }
    }

    if (outcome.hasTransactions) {
      const { transactionCount } = outcome
      const label =
        transactionCount === 1
          ? "1 transação"
          : `${transactionCount} transações`

      return {
        error: `Esta categoria está vinculada a ${label}. Desvincule-as nas transações antes de excluir.`,
      }
    }
  } catch {
    return { error: "Não foi possível excluir a categoria" }
  }

  return { data: { success: true } }
}
