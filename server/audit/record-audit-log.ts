import {
  auditActionSet,
  auditEntityTypeSet,
  type AuditAction,
  type AuditEntityType,
} from "@/lib/audit/actions"
import { auditSnapshotsEqual, toAuditSnapshot } from "@/lib/audit/snapshot"
import { db } from "@/lib/db"
import { auditLogs } from "@/lib/db/schema"

import type { AuditActor } from "./get-audit-actor"

type AuditWriter =
  typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0]

export class AuditLogWriteError extends Error {
  constructor() {
    super("Não foi possível registrar o log de auditoria")
    this.name = "AuditLogWriteError"
  }
}

export function getAuditErrorMessage(error: unknown): string | null {
  return error instanceof AuditLogWriteError ? error.message : null
}

export type RecordAuditLogInput = {
  organizationId: string
  actor: AuditActor
  action: AuditAction
  entityType: AuditEntityType
  entityId?: string | null
  entityLabel: string
  previous?: unknown
  next?: unknown
}

export async function recordAuditLog(
  writer: AuditWriter,
  input: RecordAuditLogInput
): Promise<void> {
  if (!auditActionSet.has(input.action)) {
    throw new Error(`Unknown audit action: ${input.action}`)
  }

  if (!auditEntityTypeSet.has(input.entityType)) {
    throw new Error(`Unknown audit entity type: ${input.entityType}`)
  }

  const previous = toAuditSnapshot(input.previous)
  const next = toAuditSnapshot(input.next)

  if (auditSnapshotsEqual(previous, next)) {
    return
  }

  const [row] = await writer
    .insert(auditLogs)
    .values({
      id: crypto.randomUUID(),
      organizationId: input.organizationId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      entityLabel: input.entityLabel,
      previous,
      next,
      actorUserId: input.actor.userId,
      actorName: input.actor.name,
      actorEmail: input.actor.email,
      actorRole: input.actor.role,
      actorImage: input.actor.image,
      sessionId: input.actor.sessionId,
      impersonatedBy: input.actor.impersonatedBy,
      ipAddress: input.actor.ipAddress,
      userAgent: input.actor.userAgent,
      createdAt: new Date(),
    })
    .returning({ id: auditLogs.id })

  if (!row) {
    throw new AuditLogWriteError()
  }
}
