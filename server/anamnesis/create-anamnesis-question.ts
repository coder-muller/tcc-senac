"use server"

import { and, eq, max } from "drizzle-orm"

import { db } from "@/lib/db"
import { anamnesisQuestions, anamnesisSections } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"

import { requireAnamnesisAccess } from "./anamnesis-access"
import {
  createAnamnesisQuestionSchema,
  type AnamnesisQuestion,
} from "./anamnesis-schema"

export async function createAnamnesisQuestion(input: {
  sectionId: string
  label: string
  type: AnamnesisQuestion["type"]
}): Promise<{ data: AnamnesisQuestion } | { error: string }> {
  const result = createAnamnesisQuestionSchema.safeParse(input)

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

  const now = new Date()
  const organizationId = context.data.organizationId

  try {
    const created = await db.transaction(async (tx) => {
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

      const [agg] = await tx
        .select({ maxPosition: max(anamnesisQuestions.position) })
        .from(anamnesisQuestions)
        .where(
          and(
            eq(anamnesisQuestions.sectionId, result.data.sectionId),
            eq(anamnesisQuestions.organizationId, organizationId)
          )
        )

      const [row] = await tx
        .insert(anamnesisQuestions)
        .values({
          id: crypto.randomUUID(),
          organizationId,
          sectionId: result.data.sectionId,
          label: result.data.label,
          type: result.data.type,
          position: (agg?.maxPosition ?? -1) + 1,
          archivedAt: null,
          createdAt: now,
          updatedAt: now,
        })
        .returning({
          id: anamnesisQuestions.id,
          sectionId: anamnesisQuestions.sectionId,
          label: anamnesisQuestions.label,
          type: anamnesisQuestions.type,
          position: anamnesisQuestions.position,
          archivedAt: anamnesisQuestions.archivedAt,
        })

      if (!row) {
        return {
          ok: false as const,
          error: "Não foi possível criar a pergunta",
        }
      }

      return { ok: true as const, data: row }
    })

    if (!created.ok) {
      return { error: created.error }
    }

    await tryRecordAuditLog({
      organizationId,
      actor,
      action: "anamnesis.question.create",
      entityType: "anamnesis_question",
      entityId: created.data.id,
      entityLabel: created.data.label,
      previous: null,
      next: created.data,
    })

    return { data: created.data }
  } catch {
    return { error: "Não foi possível criar a pergunta" }
  }
}
