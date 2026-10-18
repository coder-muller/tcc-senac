import { relations } from "drizzle-orm"
import { bigint, boolean, pgTable, text, timestamp } from "drizzle-orm/pg-core"

import { DEFAULT_STORAGE_LIMIT_BYTES } from "@/lib/storage/storage-limit"

import { organizations } from "./auth"

export const organizationSettings = pgTable("organization_settings", {
  organizationId: text("organization_id")
    .primaryKey()
    .references(() => organizations.id, { onDelete: "cascade" }),
  waitingEnabled: boolean("waiting_enabled").default(false).notNull(),
  anamnesisEnabled: boolean("anamnesis_enabled").default(false).notNull(),
  sessionsEnabled: boolean("sessions_enabled").default(false).notNull(),
  confirmationsEnabled: boolean("confirmations_enabled")
    .default(false)
    .notNull(),
  eventOverlapAllowed: boolean("event_overlap_allowed")
    .default(false)
    .notNull(),
  storageLimitBytes: bigint("storage_limit_bytes", { mode: "number" })
    .default(DEFAULT_STORAGE_LIMIT_BYTES)
    .notNull(),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at")
    .$onUpdate(() => new Date())
    .notNull(),
})

export type OrganizationSettings = typeof organizationSettings.$inferSelect

export const organizationSettingsRelations = relations(
  organizationSettings,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [organizationSettings.organizationId],
      references: [organizations.id],
    }),
  })
)
