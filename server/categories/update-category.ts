"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { isUniqueViolation } from "@/lib/db/errors"
import { categories, type Category } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import {
  getAuditErrorMessage,
  recordAuditLog,
} from "@/server/audit/record-audit-log"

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

  const nameTaken = await categoryNameTaken({
    organizationId: context.data.organizationId,
    name: result.data.name,
    excludeId: result.data.id,
  })

  if (nameTaken) {
    return { error: "Já existe uma categoria com esse nome" }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  try {
    const category = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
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
        return { ok: false as const, error: "Categoria não encontrada" }
      }

      const [updated] = await tx
        .update(categories)
        .set({
          name: result.data.name,
          updatedAt: new Date(),
        })
        .where(eq(categories.id, result.data.id))
        .returning()

      if (!updated) {
        return {
          ok: false as const,
          error: "Não foi possível atualizar a categoria",
        }
      }

      await recordAuditLog(tx, {
        organizationId: context.data.organizationId,
        actor,
        action: "category.update",
        entityType: "category",
        entityId: updated.id,
        entityLabel: updated.name,
        previous: existing,
        next: updated,
      })

      return { ok: true as const, data: updated }
    })

    if (!category.ok) {
      return { error: category.error }
    }

    return { data: category.data }
  } catch (error) {
    const auditError = getAuditErrorMessage(error)

    if (auditError) {
      return { error: auditError }
    }

    if (isUniqueViolation(error)) {
      return { error: "Já existe uma categoria com esse nome" }
    }

    return { error: "Não foi possível atualizar a categoria" }
  }
}
