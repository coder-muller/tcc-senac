import { relations } from "drizzle-orm"
import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core"

import { organizations, users } from "./auth"
import { customers } from "./customers"

export const customerDocuments = pgTable(
  "customer_documents",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    originalName: text("original_name").notNull(),
    contentType: text("content_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    storageKey: text("storage_key").notNull(),
    createdByUserId: text("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("customer_documents_storageKey_uidx").on(table.storageKey),
    index("customer_documents_organizationId_customerId_createdAt_idx").on(
      table.organizationId,
      table.customerId,
      table.createdAt
    ),
    index("customer_documents_organizationId_sizeBytes_id_idx").on(
      table.organizationId,
      table.sizeBytes,
      table.id
    ),
  ]
)

export type CustomerDocument = typeof customerDocuments.$inferSelect

export const customerDocumentsRelations = relations(
  customerDocuments,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [customerDocuments.organizationId],
      references: [organizations.id],
    }),
    customer: one(customers, {
      fields: [customerDocuments.customerId],
      references: [customers.id],
    }),
    createdBy: one(users, {
      fields: [customerDocuments.createdByUserId],
      references: [users.id],
    }),
  })
)
