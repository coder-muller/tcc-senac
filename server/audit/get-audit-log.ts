"use server"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { auditLogs } from "@/lib/db/schema"
import type { AuditSnapshot } from "@/lib/audit/snapshot"

import { auditLogIdSchema, type AuditLogDetails } from "./audit-schema"
import { requireAuditAccess } from "./require-audit-access"

function asSnapshot(value: unknown): AuditSnapshot | null {
  if (value == null || typeof value !== "object" || Array.isArray(value)) {
    return null
  }

  return value as AuditSnapshot
}

export async function getAuditLog(input: {
  id: string
}): Promise<{ data: AuditLogDetails } | { error: string }> {
  const result = auditLogIdSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Registro inválido" }
  }

  const context = await requireAuditAccess(
    "Você não tem permissão para ver os registros de auditoria"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const [row] = await db
    .select()
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.id, result.data.id),
        eq(auditLogs.organizationId, context.data.organizationId)
      )
    )
    .limit(1)

  if (!row) {
    return { error: "Registro não encontrado" }
  }

  return {
    data: {
      id: row.id,
      action: row.action,
      entityType: row.entityType,
      entityId: row.entityId,
      entityLabel: row.entityLabel,
      actorName: row.actorName,
      actorEmail: row.actorEmail,
      actorRole: row.actorRole,
      actorImage: row.actorImage,
      createdAt: row.createdAt,
      previous: asSnapshot(row.previous),
      next: asSnapshot(row.next),
      actorUserId: row.actorUserId,
      sessionId: row.sessionId,
      impersonatedBy: row.impersonatedBy,
      ipAddress: row.ipAddress,
      userAgent: row.userAgent,
    },
  }
}
