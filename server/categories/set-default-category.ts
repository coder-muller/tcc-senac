"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { isUniqueViolation } from "@/lib/db/errors"
import { categories, type Category } from "@/lib/db/schema"

import { requireCategoryAccess } from "./category-access"
import { setDefaultCategorySchema } from "./category-schema"

export async function setDefaultCategory(input: {
  id: string
}): Promise<{ data: Category } | { error: string }> {
  const result = setDefaultCategorySchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Categoria inválida" }
  }

  const context = await requireCategoryAccess(
    "update",
    "Você não tem permissão para editar categorias"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  try {
    const category = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({
          id: categories.id,
          isDefault: categories.isDefault,
        })
        .from(categories)
        .where(
          and(
            eq(categories.id, result.data.id),
            eq(categories.organizationId, context.data.organizationId)
          )
        )
        .for("update")
        .limit(1)

      if (!existing) {
        return null
      }

      if (existing.isDefault) {
        const [current] = await tx
          .select()
          .from(categories)
          .where(eq(categories.id, existing.id))
          .limit(1)

        return current ?? null
      }

      const now = new Date()

      await tx
        .update(categories)
        .set({ isDefault: false, updatedAt: now })
        .where(
          and(
            eq(categories.organizationId, context.data.organizationId),
            eq(categories.isDefault, true)
          )
        )

      const [updated] = await tx
        .update(categories)
        .set({ isDefault: true, updatedAt: now })
        .where(
          and(
            eq(categories.id, existing.id),
            eq(categories.organizationId, context.data.organizationId)
          )
        )
        .returning()

      return updated ?? null
    })

    if (!category) {
      return { error: "Categoria não encontrada" }
    }

    return { data: category }
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Já existe uma categoria padrão" }
    }

    return { error: "Não foi possível marcar a categoria como padrão" }
  }
}
