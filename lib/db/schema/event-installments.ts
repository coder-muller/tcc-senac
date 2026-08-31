import { relations } from "drizzle-orm"
import {
  date,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core"

import { organizations } from "./auth"
import { customers } from "./customers"
import { events } from "./events"

export const eventInstallments = pgTable(
  "event_installments",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    totalCount: integer("total_count").notNull(),
    dueDate: date("due_date", { mode: "string" }).notNull(),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("event_installments_organizationId_eventId_number_idx").on(
      table.organizationId,
      table.eventId,
      table.number
    ),
    index("event_installments_organizationId_customerId_dueDate_idx").on(
      table.organizationId,
      table.customerId,
      table.dueDate
    ),
    index("event_installments_eventId_idx").on(table.eventId),
  ]
)

export type EventInstallment = typeof eventInstallments.$inferSelect

export const eventInstallmentsRelations = relations(
  eventInstallments,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [eventInstallments.organizationId],
      references: [organizations.id],
    }),
    event: one(events, {
      fields: [eventInstallments.eventId],
      references: [events.id],
    }),
    customer: one(customers, {
      fields: [eventInstallments.customerId],
      references: [customers.id],
    }),
  })
)
