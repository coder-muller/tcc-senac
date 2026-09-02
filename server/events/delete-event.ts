"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { events } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { requireEventAccess } from "./event-access"
import { eventIdSchema } from "./event-schema"

export async function deleteEvent(input: {
  id: string
}): Promise<{ data: { success: true } } | { error: string }> {
  const result = eventIdSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Evento inválido" }
  }

  const context = await requireEventAccess(
    "delete",
    "Você não tem permissão para excluir eventos"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  const outcome = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(events)
      .where(
        and(
          eq(events.id, result.data.id),
          eq(events.organizationId, context.data.organizationId)
        )
      )
      .for("update")
      .limit(1)

    if (!existing) {
      return { ok: false as const }
    }

    const [deleted] = await tx
      .delete(events)
      .where(
        and(
          eq(events.id, existing.id),
          eq(events.organizationId, context.data.organizationId)
        )
      )
      .returning({ id: events.id })

    if (!deleted) {
      return { ok: false as const }
    }

    return { ok: true as const, existing }
  })

  if (!outcome.ok) {
    return { error: "Evento não encontrado" }
  }

  await tryRecordAuditLog({
    organizationId: context.data.organizationId,
    actor,
    action: "event.delete",
    entityType: "event",
    entityId: outcome.existing.id,
    entityLabel: outcome.existing.title,
    previous: outcome.existing,
    next: null,
  })

  publishRealtime({
    organizationId: context.data.organizationId,
    topics: ["events", "transactions"],
  })

  return { data: { success: true } }
}
