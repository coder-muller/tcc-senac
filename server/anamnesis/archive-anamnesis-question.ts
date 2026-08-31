"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { anamnesisQuestions } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"

import { requireAnamnesisAccess } from "./anamnesis-access"
import {
  archiveAnamnesisItemSchema,
  type AnamnesisQuestion,
} from "./anamnesis-schema"

export async function archiveAnamnesisQuestion(input: {
  id: string
  archived: boolean
}): Promise<{ data: AnamnesisQuestion } | { error: string }> {
  const result = archiveAnamnesisItemSchema.safeParse(input)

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
  const now = new Date()
  const archivedAt = result.data.archived ? now : null

  try {
    const outcome = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({
          id: anamnesisQuestions.id,
          sectionId: anamnesisQuestions.sectionId,
          label: anamnesisQuestions.label,
          type: anamnesisQuestions.type,
          position: anamnesisQuestions.position,
          archivedAt: anamnesisQuestions.archivedAt,
        })
        .from(anamnesisQuestions)
        .where(
          and(
            eq(anamnesisQuestions.id, result.data.id),
            eq(anamnesisQuestions.organizationId, organizationId)
          )
        )
        .for("update")
        .limit(1)

      if (!existing) {
        return { ok: false as const, error: "Pergunta não encontrada" }
      }

      const [updated] = await tx
        .update(anamnesisQuestions)
        .set({
          archivedAt,
          updatedAt: now,
        })
        .where(
          and(
            eq(anamnesisQuestions.id, result.data.id),
            eq(anamnesisQuestions.organizationId, organizationId)
          )
        )
        .returning({
          id: anamnesisQuestions.id,
          sectionId: anamnesisQuestions.sectionId,
          label: anamnesisQuestions.label,
          type: anamnesisQuestions.type,
          position: anamnesisQuestions.position,
          archivedAt: anamnesisQuestions.archivedAt,
        })

      if (!updated) {
        return {
          ok: false as const,
          error: "Não foi possível atualizar a pergunta",
        }
      }

      return { ok: true as const, data: updated, existing }
    })

    if (!outcome.ok) {
      return { error: outcome.error }
    }

    await tryRecordAuditLog({
      organizationId,
      actor,
      action: result.data.archived
        ? "anamnesis.question.archive"
        : "anamnesis.question.restore",
      entityType: "anamnesis_question",
      entityId: outcome.data.id,
      entityLabel: outcome.data.label,
      previous: outcome.existing,
      next: outcome.data,
    })

    return { data: outcome.data }
  } catch {
    return { error: "Não foi possível atualizar a pergunta" }
  }
}
