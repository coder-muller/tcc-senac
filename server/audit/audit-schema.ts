import { z } from "zod"

import { LIST_PAGE_SIZE } from "@/lib/list-page"
import type { AuditAction, AuditEntityType } from "@/lib/audit/actions"
import type { AuditSnapshot } from "@/lib/audit/snapshot"

/** Cumulative: `medium` keeps medium and high, `high` keeps only high. */
export const auditLevelFilters = ["all", "medium", "high"] as const

export type AuditLevelFilter = (typeof auditLevelFilters)[number]

export const getAuditLogsSchema = z.object({
  search: z
    .string()
    .trim()
    .max(128, "A busca deve ter no máximo 128 caracteres")
    .optional()
    .transform((value) => value || undefined),
  level: z.enum(auditLevelFilters).default("all"),
  page: z.coerce
    .number()
    .int("A página deve ser um número inteiro")
    .min(1, "A página deve ser maior que 0")
    .default(1),
  limit: z.coerce
    .number()
    .int("O limite deve ser um número inteiro")
    .min(1, "O limite deve ser maior que 0")
    .max(100, "O limite deve ser no máximo 100")
    .default(LIST_PAGE_SIZE),
})

export const auditLogIdSchema = z.object({
  id: z.uuid("Registro inválido"),
})

export type GetAuditLogsInput = z.input<typeof getAuditLogsSchema>
export type GetAuditLogsData = z.output<typeof getAuditLogsSchema>

export type AuditLogListItem = {
  id: string
  action: AuditAction | string
  entityType: AuditEntityType | string
  entityId: string | null
  entityLabel: string
  actorName: string
  actorEmail: string
  actorRole: string
  actorImage: string | null
  createdAt: Date
}

export type AuditLogDetails = AuditLogListItem & {
  previous: AuditSnapshot | null
  next: AuditSnapshot | null
  actorUserId: string | null
  sessionId: string | null
  ipAddress: string | null
  userAgent: string | null
}

export type AuditPermissions = {
  canRead: boolean
}

export type PaginatedResult<T> = {
  data: T[]
  total: number
}

/** A page of the infinite list: `nextPageFromTotal` reads `page`/`limit`. */
export type AuditLogsPage = PaginatedResult<AuditLogListItem> & {
  page: number
  limit: number
}
