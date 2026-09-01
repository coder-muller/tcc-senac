"use server"

import { eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { anamnesisSettings } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"

import { requireAnamnesisAccess } from "./anamnesis-access"
import {
  updateAnamnesisTermSchema,
  type AnamnesisTerm,
  type UpdateAnamnesisTermInput,
} from "./anamnesis-schema"

export async function updateAnamnesisTerm(
  input: UpdateAnamnesisTermInput
): Promise<{ data: AnamnesisTerm } | { error: string }> {
  const result = updateAnamnesisTermSchema.safeParse(input)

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

  try {
    const [existing] = await db
      .select({
        termEnabled: anamnesisSettings.termEnabled,
        termText: anamnesisSettings.termText,
        city: anamnesisSettings.city,
      })
      .from(anamnesisSettings)
      .where(eq(anamnesisSettings.organizationId, organizationId))
      .limit(1)

    const [row] = await db
      .insert(anamnesisSettings)
      .values({
        organizationId,
        termEnabled: result.data.termEnabled,
        termText: result.data.termText,
        city: result.data.city,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: anamnesisSettings.organizationId,
        set: {
          termEnabled: result.data.termEnabled,
          termText: result.data.termText,
          city: result.data.city,
          updatedAt: now,
        },
      })
      .returning({
        termEnabled: anamnesisSettings.termEnabled,
        termText: anamnesisSettings.termText,
        city: anamnesisSettings.city,
      })

    if (!row) {
      return { error: "Não foi possível atualizar o termo" }
    }

    await tryRecordAuditLog({
      organizationId,
      actor,
      action: "anamnesis.term.update",
      entityType: "anamnesis_template",
      entityId: organizationId,
      entityLabel: "Termo de responsabilidade",
      previous: existing ?? null,
      next: row,
    })

    return { data: row }
  } catch {
    return { error: "Não foi possível atualizar o termo" }
  }
}
