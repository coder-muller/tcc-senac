"use server"

import { db } from "@/lib/db"
import { isUniqueViolation } from "@/lib/db/errors"
import { categories, type Category } from "@/lib/db/schema"

import { requireCategoryAccess } from "./category-access"
import { categoryNameTaken } from "./category-name"
import {
  createCategorySchema,
  type CreateCategoryInput,
} from "./category-schema"

export async function createCategory(
  input: CreateCategoryInput
): Promise<{ data: Category } | { error: string }> {
  const result = createCategorySchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireCategoryAccess(
    "create",
    "Você não tem permissão para criar categorias"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const nameTaken = await categoryNameTaken({
    organizationId: context.data.organizationId,
    name: result.data.name,
  })

  if (nameTaken) {
    return { error: "Já existe uma categoria com esse nome" }
  }

  const now = new Date()

  try {
    const [category] = await db
      .insert(categories)
      .values({
        id: crypto.randomUUID(),
        organizationId: context.data.organizationId,
        name: result.data.name,
        isDefault: false,
        createdAt: now,
        updatedAt: now,
      })
      .returning()

    if (!category) {
      return { error: "Não foi possível criar a categoria" }
    }

    return { data: category }
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Já existe uma categoria com esse nome" }
    }

    return { error: "Não foi possível criar a categoria" }
  }
}
