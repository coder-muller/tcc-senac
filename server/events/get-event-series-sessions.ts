"use server"

import { and, asc, eq } from "drizzle-orm"

import type { SeriesSessionSummary } from "@/lib/calendar"
import { db } from "@/lib/db"
import { events } from "@/lib/db/schema"

import { requireEventAccess } from "./event-access"
import { eventIdSchema } from "./event-schema"

/**
 * Every session of the package one event belongs to, in order. The calendar
 * only holds the visible range, so the scope step asks for the rest here.
 */
export async function getEventSeriesSessions(input: {
  id: string
}): Promise<{ data: SeriesSessionSummary[] } | { error: string }> {
  const result = eventIdSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Evento inválido" }
  }

  const context = await requireEventAccess(
    "read",
    "Você não tem permissão para ver eventos"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const [existing] = await db
    .select({ seriesId: events.seriesId })
    .from(events)
    .where(
      and(
        eq(events.id, result.data.id),
        eq(events.organizationId, context.data.organizationId)
      )
    )
    .limit(1)

  if (!existing) {
    return { error: "Evento não encontrado" }
  }

  if (!existing.seriesId) {
    return { error: "Este evento não faz parte de um pacote" }
  }

  const rows = await db
    .select({
      id: events.id,
      start: events.start,
      end: events.end,
      allDay: events.allDay,
      canceledAt: events.canceledAt,
    })
    .from(events)
    .where(
      and(
        eq(events.organizationId, context.data.organizationId),
        eq(events.seriesId, existing.seriesId)
      )
    )
    .orderBy(asc(events.start), asc(events.id))

  return {
    data: rows.map((row) => ({
      id: row.id,
      start: row.start,
      end: row.end,
      allDay: row.allDay,
      canceled: row.canceledAt !== null,
    })),
  }
}
