"use server"

import { and, eq, isNull } from "drizzle-orm"

import { db } from "@/lib/db"
import { anamnesisQuestions, anamnesisSections } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"

import { requireAnamnesisAccess } from "./anamnesis-access"
import { archiveAnamnesisItemSchema } from "./anamnesis-schema"

export async function archiveAnamnesisSection(input: {
  id: string
  archived: boolean
}): Promise<
  | {
      data: {
        id: string
        title: string
        position: number
        archivedAt: Date | null
      }
    }
  | { error: string }
> {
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
          id: anamnesisSections.id,
          title: anamnesisSections.title,
          position: anamnesisSections.position,
          archivedAt: anamnesisSections.archivedAt,
        })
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

      const [updated] = await tx
        .update(anamnesisSections)
        .set({
          archivedAt,
          updatedAt: now,
        })
        .where(
          and(
            eq(anamnesisSections.id, result.data.id),
            eq(anamnesisSections.organizationId, organizationId)
          )
        )
        .returning({
          id: anamnesisSections.id,
          title: anamnesisSections.title,
          position: anamnesisSections.position,
          archivedAt: anamnesisSections.archivedAt,
        })

      if (!updated) {
        return {
          ok: false as const,
          error: "Não foi possível atualizar a seção",
        }
      }

      if (result.data.archived) {
        await tx
          .update(anamnesisQuestions)
          .set({
            archivedAt: now,
            updatedAt: now,
          })
          .where(
            and(
              eq(anamnesisQuestions.sectionId, result.data.id),
              eq(anamnesisQuestions.organizationId, organizationId),
              isNull(anamnesisQuestions.archivedAt)
            )
          )
      } else if (existing.archivedAt !== null) {
        // The cascade above stamps the section's own archivedAt, so restoring
        // by that timestamp leaves questions archived on their own untouched.
        await tx
          .update(anamnesisQuestions)
          .set({
            archivedAt: null,
            updatedAt: now,
          })
          .where(
            and(
              eq(anamnesisQuestions.sectionId, result.data.id),
              eq(anamnesisQuestions.organizationId, organizationId),
              eq(anamnesisQuestions.archivedAt, existing.archivedAt)
            )
          )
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
        ? "anamnesis.section.archive"
        : "anamnesis.section.restore",
      entityType: "anamnesis_section",
      entityId: outcome.data.id,
      entityLabel: outcome.data.title,
      previous: outcome.existing,
      next: outcome.data,
    })

    return { data: outcome.data }
  } catch {
    return { error: "Não foi possível atualizar a seção" }
  }
}
