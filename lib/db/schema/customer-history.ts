import { relations, sql } from "drizzle-orm"
import { date, index, pgTable, text, timestamp } from "drizzle-orm/pg-core"

import { organizations, users } from "./auth"
import { customers } from "./customers"

export const customerHistory = pgTable(
  "customer_history",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    description: text("description").notNull(),
    occurredOn: date("occurred_on", { mode: "string" }).notNull(),
    createdByUserId: text("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("customer_history_organizationId_customerId_occurredOn_idx").on(
      table.organizationId,
      table.customerId,
      table.occurredOn
    ),
    index("customer_history_customerId_idx").on(table.customerId),
    index("customer_history_createdByUserId_idx").on(table.createdByUserId),
    index("customer_history_search_description_idx").using(
      "gin",
      sql`lower(public.immutable_unaccent(${table.description})) gin_trgm_ops`
    ),
  ]
)

export type CustomerHistoryRecord = typeof customerHistory.$inferSelect

export const customerHistoryRelations = relations(
  customerHistory,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [customerHistory.organizationId],
      references: [organizations.id],
    }),
    customer: one(customers, {
      fields: [customerHistory.customerId],
      references: [customers.id],
    }),
    createdBy: one(users, {
      fields: [customerHistory.createdByUserId],
      references: [users.id],
    }),
  })
)
