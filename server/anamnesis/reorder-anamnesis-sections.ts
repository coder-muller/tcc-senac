"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { anamnesisSections } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"

import { requireAnamnesisAccess } from "./anamnesis-access"
import { reorderAnamnesisSectionsSchema } from "./anamnesis-schema"

export async function reorderAnamnesisSections(input: {
  orderedIds: string[]
}): Promise<{ data: { success: true } } | { error: string }> {
  const result = reorderAnamnesisSectionsSchema.safeParse(input)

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
      const rows = await tx
        .select({
          id: anamnesisSections.id,
          position: anamnesisSections.position,
        })
        .from(anamnesisSections)
        .where(eq(anamnesisSections.organizationId, organizationId))
        .for("update")

      const orgIds = new Set(rows.map((row) => row.id))

      // The editor only reorders active sections, so the payload is a subset.
      if (result.data.orderedIds.some((id) => !orgIds.has(id))) {
        return { ok: false as const, error: "Ordem inválida" }
      }

      const now = new Date()
      const previous = [...rows]
        .sort((a, b) => a.position - b.position)
        .map((row) => row.id)

      for (const [position, id] of result.data.orderedIds.entries()) {
        await tx
          .update(anamnesisSections)
          .set({ position, updatedAt: now })
          .where(
            and(
              eq(anamnesisSections.id, id),
              eq(anamnesisSections.organizationId, organizationId)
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
      action: "anamnesis.section.reorder",
      entityType: "anamnesis_section",
      entityId: organizationId,
      entityLabel: "Ordem das seções",
      previous: { orderedIds: outcome.previous },
      next: { orderedIds: result.data.orderedIds },
    })

    return { data: { success: true } }
  } catch {
    return { error: "Não foi possível reordenar as seções" }
  }
}
