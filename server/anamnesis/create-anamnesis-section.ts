"use server"

import { eq, max } from "drizzle-orm"

import { db } from "@/lib/db"
import { anamnesisSections } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"

import { requireAnamnesisAccess } from "./anamnesis-access"
import {
  createAnamnesisSectionSchema,
  type AnamnesisSectionFormInput,
} from "./anamnesis-schema"

export async function createAnamnesisSection(
  input: AnamnesisSectionFormInput
): Promise<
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
  const result = createAnamnesisSectionSchema.safeParse(input)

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
      const [agg] = await tx
        .select({ maxPosition: max(anamnesisSections.position) })
        .from(anamnesisSections)
        .where(eq(anamnesisSections.organizationId, organizationId))

      const [row] = await tx
        .insert(anamnesisSections)
        .values({
          id: crypto.randomUUID(),
          organizationId,
          title: result.data.title,
          position: (agg?.maxPosition ?? -1) + 1,
          archivedAt: null,
          createdAt: now,
          updatedAt: now,
        })
        .returning({
          id: anamnesisSections.id,
          title: anamnesisSections.title,
          position: anamnesisSections.position,
          archivedAt: anamnesisSections.archivedAt,
        })

      return row
    })

    if (!created) {
      return { error: "Não foi possível criar a seção" }
    }

    await tryRecordAuditLog({
      organizationId,
      actor,
      action: "anamnesis.section.create",
      entityType: "anamnesis_section",
      entityId: created.id,
      entityLabel: created.title,
      previous: null,
      next: created,
    })

    return { data: created }
  } catch {
    return { error: "Não foi possível criar a seção" }
  }
}
