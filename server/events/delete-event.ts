"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { events } from "@/lib/db/schema"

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

  const [deleted] = await db
    .delete(events)
    .where(
      and(
        eq(events.id, result.data.id),
        eq(events.organizationId, context.data.organizationId)
      )
    )
    .returning({ id: events.id })

  if (!deleted) {
    return { error: "Evento não encontrado" }
  }

  return { data: { success: true } }
}
