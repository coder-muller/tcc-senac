"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { anamnesisQuestions, anamnesisSections } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"

import { requireAnamnesisAccess } from "./anamnesis-access"
import { reorderAnamnesisQuestionsSchema } from "./anamnesis-schema"

export async function reorderAnamnesisQuestions(input: {
  sectionId: string
  orderedIds: string[]
}): Promise<{ data: { success: true } } | { error: string }> {
  const result = reorderAnamnesisQuestionsSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireAnamnesisAccess(
    "anamnesisTemplate",
    "update",
    "Você não tem permissão para editar o modelo de anamnese"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  const organizationId = context.data.organizationId
  const uniqueIds = new Set(result.data.orderedIds)

  if (uniqueIds.size !== result.data.orderedIds.length) {
    return { error: "Ordem inválida" }
  }

  try {
    const outcome = await db.transaction(async (tx) => {
      const [section] = await tx
        .select({ id: anamnesisSections.id })
        .from(anamnesisSections)
        .where(
          and(
            eq(anamnesisSections.id, result.data.sectionId),
            eq(anamnesisSections.organizationId, organizationId)
          )
        )
        .for("update")
        .limit(1)

      if (!section) {
        return { ok: false as const, error: "Seção não encontrada" }
      }

      const rows = await tx
        .select({
          id: anamnesisQuestions.id,
          position: anamnesisQuestions.position,
        })
        .from(anamnesisQuestions)
        .where(
          and(
            eq(anamnesisQuestions.sectionId, result.data.sectionId),
            eq(anamnesisQuestions.organizationId, organizationId)
          )
        )
        .for("update")

      const sectionQuestionIds = new Set(rows.map((row) => row.id))

      // The editor only reorders active questions, so the payload is a subset.
      if (result.data.orderedIds.some((id) => !sectionQuestionIds.has(id))) {
        return { ok: false as const, error: "Ordem inválida" }
      }

      const now = new Date()
      const previous = [...rows]
        .sort((a, b) => a.position - b.position)
        .map((row) => row.id)

      for (const [position, id] of result.data.orderedIds.entries()) {
        await tx
          .update(anamnesisQuestions)
          .set({ position, updatedAt: now })
          .where(
            and(
              eq(anamnesisQuestions.id, id),
              eq(anamnesisQuestions.sectionId, result.data.sectionId),
              eq(anamnesisQuestions.organizationId, organizationId)
            )
          )
      }

      return { ok: true as const, previous }
    })

    if (!outcome.ok) {
      return { error: outcome.error }
    }

    await tryRecordAuditLog({
      organizationId,
      actor,
      action: "anamnesis.question.reorder",
      entityType: "anamnesis_question",
      entityId: result.data.sectionId,
      entityLabel: "Ordem das perguntas",
      previous: { orderedIds: outcome.previous },
      next: { orderedIds: result.data.orderedIds },
    })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível reordenar as perguntas" }
  }
}
