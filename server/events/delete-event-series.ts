"use server"

import { and, eq, inArray } from "drizzle-orm"

import { db } from "@/lib/db"
import { events, transactions } from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { requireEventAccess } from "./event-access"
import {
  deleteEventSeriesSchema,
  type DeleteEventSeriesInput,
} from "./series-schema"

/** Removes every session of a package. Refused while any of them is paid. */
export async function deleteEventSeries(
  input: DeleteEventSeriesInput
): Promise<{ data: { count: number } } | { error: string }> {
  const result = deleteEventSeriesSchema.safeParse(input)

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
      .select({ id: events.id, seriesId: events.seriesId, title: events.title })
      .from(events)
      .where(
        and(
          eq(events.id, result.data.id),
          eq(events.organizationId, context.data.organizationId)
        )
      )
      .limit(1)

    if (!existing) {
      return { ok: false as const, error: "Evento não encontrado" }
    }

    if (!existing.seriesId) {
      return {
        ok: false as const,
        error: "Este evento não faz parte de um pacote",
      }
    }

    const sessions = await tx
      .select({ id: events.id })
      .from(events)
      .where(
        and(
          eq(events.organizationId, context.data.organizationId),
          eq(events.seriesId, existing.seriesId)
        )
      )
      .for("update")

    const sessionIds = sessions.map((session) => session.id)

    const [paid] = await tx
      .select({ id: transactions.id })
      .from(transactions)
      .where(
        and(
          eq(transactions.organizationId, context.data.organizationId),
          inArray(transactions.eventId, sessionIds)
        )
      )
      .limit(1)

    if (paid) {
      return {
        ok: false as const,
        error: "Desfaça os pagamentos antes de excluir o pacote",
      }
    }

    const deleted = await tx
      .delete(events)
      .where(
        and(
          eq(events.organizationId, context.data.organizationId),
          inArray(events.id, sessionIds)
        )
      )
      .returning({ id: events.id })

    return {
      ok: true as const,
      seriesId: existing.seriesId,
      title: existing.title,
      count: deleted.length,
    }
  })

  if (!outcome.ok) {
    return { error: outcome.error }
  }

  await tryRecordAuditLog({
    organizationId: context.data.organizationId,
    actor,
    action: "event.series.delete",
    entityType: "event",
    entityId: result.data.id,
    entityLabel: outcome.title,
    previous: { seriesId: outcome.seriesId, sessions: outcome.count },
    next: null,
  })

  publishRealtime({
    organizationId: context.data.organizationId,
    topics: ["events", "transactions"],
  })

  return { data: { count: outcome.count } }
}
