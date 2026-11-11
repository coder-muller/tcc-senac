import { relations, sql } from "drizzle-orm"
import { index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core"

import { organizations, users } from "./auth"

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    entityLabel: text("entity_label").notNull(),
    previous: jsonb("previous").$type<Record<string, unknown> | null>(),
    next: jsonb("next").$type<Record<string, unknown> | null>(),
    actorUserId: text("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    actorName: text("actor_name").notNull(),
    actorEmail: text("actor_email").notNull(),
    actorRole: text("actor_role").notNull(),
    actorImage: text("actor_image"),
    sessionId: text("session_id"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at").notNull(),
  },
  (table) => [
    // Read backwards for the list's `created_at desc, id desc`. A `.desc()`
    // column here would be DESC NULLS LAST, which that ORDER BY cannot use.
    index("audit_logs_organizationId_createdAt_id_idx").on(
      table.organizationId,
      table.createdAt,
      table.id
    ),
    // The level filter is a closed list of actions.
    index("audit_logs_organizationId_action_createdAt_idx").on(
      table.organizationId,
      table.action,
      table.createdAt.desc()
    ),
    index("audit_logs_actorUserId_idx").on(table.actorUserId),
    // The search box matches who did it and what it touched; `action` is an
    // internal code filtered by list, so it gets no trigram index.
    index("audit_logs_search_actorName_idx").using(
      "gin",
      sql`lower(public.immutable_unaccent(${table.actorName})) gin_trgm_ops`
    ),
    index("audit_logs_search_actorEmail_idx").using(
      "gin",
      sql`lower(public.immutable_unaccent(${table.actorEmail})) gin_trgm_ops`
    ),
    index("audit_logs_search_entityLabel_idx").using(
      "gin",
      sql`lower(public.immutable_unaccent(${table.entityLabel})) gin_trgm_ops`
    ),
  ]
)

export type AuditLog = typeof auditLogs.$inferSelect

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  organization: one(organizations, {
    fields: [auditLogs.organizationId],
    references: [organizations.id],
  }),
  actor: one(users, {
    fields: [auditLogs.actorUserId],
    references: [users.id],
  }),
}))
