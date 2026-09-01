"use server"

import { and, eq, sql } from "drizzle-orm"

import { db } from "@/lib/db"
import { anamnesisQuestions, customerAnamnesis } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"

import { requireAnamnesisAccess } from "./anamnesis-access"
import { anamnesisIdSchema } from "./anamnesis-schema"

export async function deleteAnamnesisQuestion(input: {
  id: string
}): Promise<{ data: { success: true } } | { error: string }> {
  const result = anamnesisIdSchema.safeParse(input)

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

  try {
    const outcome = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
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

      if (existing.archivedAt === null) {
        return {
          ok: false as const,
          error: "Arquive a pergunta antes de excluir",
        }
      }

      // Template cleanup is not a clinical edit, so it must not touch
      // updatedAt on sheets, nor rewrite the ones that never held the key.
      await tx
        .update(customerAnamnesis)
        .set({
          answers: sql`${customerAnamnesis.answers} - ${result.data.id}`,
        })
        .where(
          and(
            eq(customerAnamnesis.organizationId, organizationId),
            sql`jsonb_exists(${customerAnamnesis.answers}, ${result.data.id})`
          )
        )

      const [deleted] = await tx
        .delete(anamnesisQuestions)
        .where(
          and(
            eq(anamnesisQuestions.id, result.data.id),
            eq(anamnesisQuestions.organizationId, organizationId)
          )
        )
        .returning({ id: anamnesisQuestions.id })

      if (!deleted) {
        return {
          ok: false as const,
          error: "Não foi possível excluir a pergunta",
        }
      }

      return { ok: true as const, existing }
    })

    if (!outcome.ok) {
      return { error: outcome.error }
    }

    await tryRecordAuditLog({
      organizationId,
      actor,
      action: "anamnesis.question.delete",
      entityType: "anamnesis_question",
      entityId: outcome.existing.id,
      entityLabel: outcome.existing.label,
      previous: outcome.existing,
      next: null,
    })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível excluir a pergunta" }
  }
}
