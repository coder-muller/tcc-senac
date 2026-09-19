"use server"

import { and, count, desc, eq, inArray, or, sql } from "drizzle-orm"
import type { PgColumn } from "drizzle-orm/pg-core"

import { getAuditActionsAtLevel } from "@/lib/audit/actions"
import { db } from "@/lib/db"
import { auditLogs } from "@/lib/db/schema"

import {
  getAuditLogsSchema,
  type AuditLogListItem,
  type GetAuditLogsInput,
  type PaginatedResult,
} from "./audit-schema"
import { requireAuditAccess } from "./require-audit-access"

function ilikeContains(column: PgColumn, value: string) {
  const pattern = `%${value.replace(/[!%_]/g, "!$&")}%`
  return sql`unaccent(${column}) ilike unaccent(${pattern}) escape '!'`
}

export async function getAuditLogs(
  input: GetAuditLogsInput
): Promise<PaginatedResult<AuditLogListItem> | { error: string }> {
  const result = getAuditLogsSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireAuditAccess(
    "Você não tem permissão para ver os registros de auditoria"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const { search, level, page, limit } = result.data

  const filters = [eq(auditLogs.organizationId, context.data.organizationId)]

  // The level lives on the action, not on the row, so the filter is the
  // closed list of actions at that level or above.
  if (level !== "all") {
    filters.push(inArray(auditLogs.action, getAuditActionsAtLevel(level)))
  }

  if (search) {
    const match = or(
      ilikeContains(auditLogs.actorName, search),
      ilikeContains(auditLogs.actorEmail, search),
      ilikeContains(auditLogs.entityLabel, search),
      ilikeContains(auditLogs.action, search)
    )

    if (match) {
      filters.push(match)
    }
  }

  const where = and(...filters)

  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        entityLabel: auditLogs.entityLabel,
        actorName: auditLogs.actorName,
        actorEmail: auditLogs.actorEmail,
        actorRole: auditLogs.actorRole,
        actorImage: auditLogs.actorImage,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .where(where)
      .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
      .limit(limit)
      .offset((page - 1) * limit),
    db.select({ total: count() }).from(auditLogs).where(where),
  ])

  return {
    data: rows,
    total: totalRows[0]?.total ?? 0,
  }
}
