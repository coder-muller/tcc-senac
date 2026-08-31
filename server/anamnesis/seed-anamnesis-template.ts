"use server"

import { eq } from "drizzle-orm"

import { db } from "@/lib/db"
import {
  anamnesisQuestions,
  anamnesisSections,
  anamnesisSettings,
} from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"

import { requireAnamnesisAccess } from "./anamnesis-access"
import type { AnamnesisTemplate } from "./anamnesis-schema"
import {
  DEFAULT_ANAMNESIS_TERM_TEXT,
  defaultAnamnesisSections,
} from "./default-template"
import {
  anamnesisTemplateIsEmpty,
  loadAnamnesisTemplate,
} from "./load-anamnesis-template"

export async function seedAnamnesisTemplate(): Promise<
  { data: AnamnesisTemplate } | { error: string }
> {
  const context = await requireAnamnesisAccess(
    "anamnesisTemplate",
    "update",
    "Você não tem permissão para editar o modelo de anamnese"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const organizationId = context.data.organizationId
  const isEmpty = await anamnesisTemplateIsEmpty(organizationId)

  if (!isEmpty) {
    return { error: "O modelo só pode ser aplicado com o template vazio" }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  const now = new Date()

  try {
    const seeded = await db.transaction(async (tx) => {
      const [existingSection] = await tx
        .select({ id: anamnesisSections.id })
        .from(anamnesisSections)
        .where(eq(anamnesisSections.organizationId, organizationId))
        .limit(1)

      if (existingSection) {
        return { ok: false as const }
      }

      const [existingSettings] = await tx
        .select({ city: anamnesisSettings.city })
        .from(anamnesisSettings)
        .where(eq(anamnesisSettings.organizationId, organizationId))
        .limit(1)

      for (const [
        sectionPosition,
        section,
      ] of defaultAnamnesisSections.entries()) {
        const sectionId = crypto.randomUUID()

        await tx.insert(anamnesisSections).values({
          id: sectionId,
          organizationId,
          title: section.title,
          position: sectionPosition,
          archivedAt: null,
          createdAt: now,
          updatedAt: now,
        })

        if (section.questions.length === 0) {
          continue
        }

        await tx.insert(anamnesisQuestions).values(
          section.questions.map((question, questionPosition) => ({
            id: crypto.randomUUID(),
            organizationId,
            sectionId,
            label: question.label,
            type: question.type,
            position: questionPosition,
            archivedAt: null,
            createdAt: now,
            updatedAt: now,
          }))
        )
      }

      await tx
        .insert(anamnesisSettings)
        .values({
          organizationId,
          termEnabled: true,
          termText: DEFAULT_ANAMNESIS_TERM_TEXT,
          city: existingSettings?.city ?? "",
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: anamnesisSettings.organizationId,
          set: {
            termEnabled: true,
            termText: DEFAULT_ANAMNESIS_TERM_TEXT,
            updatedAt: now,
          },
        })

      return { ok: true as const }
    })

    if (!seeded.ok) {
      return { error: "O modelo só pode ser aplicado com o template vazio" }
    }

    const data = await loadAnamnesisTemplate(organizationId, {
      includeArchived: true,
    })

    await tryRecordAuditLog({
      organizationId,
      actor,
      action: "anamnesis.template.seed",
      entityType: "anamnesis_template",
      entityId: organizationId,
      entityLabel: "Modelo sugerido",
      previous: null,
      next: data,
    })

    return { data }
  } catch {
    return { error: "Não foi possível aplicar o modelo sugerido" }
  }
}
