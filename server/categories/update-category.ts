"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { isUniqueViolation } from "@/lib/db/errors"
import { categories, type Category } from "@/lib/db/schema"

import { requireCategoryAccess } from "./category-access"
import { categoryNameTaken } from "./category-name"
import {
  updateCategorySchema,
  type UpdateCategoryInput,
} from "./category-schema"

export async function updateCategory(
  input: UpdateCategoryInput
): Promise<{ data: Category } | { error: string }> {
  const result = updateCategorySchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireCategoryAccess(
    "update",
    "Você não tem permissão para editar categorias"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const [existing] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        eq(categories.id, result.data.id),
        eq(categories.organizationId, context.data.organizationId)
      )
    )
    .limit(1)

  if (!existing) {
    return { error: "Categoria não encontrada" }
  }

  const nameTaken = await categoryNameTaken({
    organizationId: context.data.organizationId,
    name: result.data.name,
    excludeId: result.data.id,
  })

  if (nameTaken) {
    return { error: "Já existe uma categoria com esse nome" }
  }

  try {
    const [category] = await db
      .update(categories)
      .set({
        name: result.data.name,
        updatedAt: new Date(),
      })
      .where(eq(categories.id, result.data.id))
      .returning()

    if (!category) {
      return { error: "Não foi possível atualizar a categoria" }
    }

    return { data: category }
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Já existe uma categoria com esse nome" }
    }

    return { error: "Não foi possível atualizar a categoria" }
  }
}
