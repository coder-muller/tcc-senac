"use server"

import { and, eq, sql } from "drizzle-orm"

import { db } from "@/lib/db"
import {
  anamnesisQuestions,
  anamnesisSections,
  customerAnamnesis,
} from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"

import { requireAnamnesisAccess } from "./anamnesis-access"
import { anamnesisIdSchema } from "./anamnesis-schema"

export async function deleteAnamnesisSection(input: {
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
        .from(anamnesisSections)
        .where(
          and(
            eq(anamnesisSections.id, result.data.id),
            eq(anamnesisSections.organizationId, organizationId)
          )
        )
        .for("update")
        .limit(1)

      if (!existing) {
        return { ok: false as const, error: "Seção não encontrada" }
      }

      if (existing.archivedAt === null) {
        return {
          ok: false as const,
          error: "Arquive a seção antes de excluir",
        }
      }

      const sectionQuestions = await tx
        .select({ id: anamnesisQuestions.id })
        .from(anamnesisQuestions)
        .where(
          and(
            eq(anamnesisQuestions.sectionId, result.data.id),
            eq(anamnesisQuestions.organizationId, organizationId)
          )
        )

      // The foreign key drops the questions, so their answer keys have to go
      // with them or the sheets keep clinical data the dialog says is gone.
      if (sectionQuestions.length > 0) {
        const questionIds = sectionQuestions.map((question) => question.id)

        await tx
          .update(customerAnamnesis)
          .set({
            answers: sql`${customerAnamnesis.answers} - ${questionIds}::text[]`,
          })
          .where(
            and(
              eq(customerAnamnesis.organizationId, organizationId),
              sql`jsonb_exists_any(${customerAnamnesis.answers}, ${questionIds}::text[])`
            )
          )
      }

      const [deleted] = await tx
        .delete(anamnesisSections)
        .where(
          and(
            eq(anamnesisSections.id, result.data.id),
            eq(anamnesisSections.organizationId, organizationId)
          )
        )
        .returning({ id: anamnesisSections.id })

      if (!deleted) {
        return {
          ok: false as const,
          error: "Não foi possível excluir a seção",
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
      action: "anamnesis.section.delete",
      entityType: "anamnesis_section",
      entityId: outcome.existing.id,
      entityLabel: outcome.existing.title,
      previous: outcome.existing,
      next: null,
    })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível excluir a seção" }
  }
}
