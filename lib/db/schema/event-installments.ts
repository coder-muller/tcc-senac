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
import { categories } from "./categories"
import { customers } from "./customers"
import { events } from "./events"

export const eventInstallments = pgTable(
  "event_installments",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    /** Null for a plan that hangs off the customer alone, with no event. */
    eventId: text("event_id").references(() => events.id, {
      onDelete: "cascade",
    }),
    /**
     * Groups the installments of an event-less plan, the way `eventId` groups
     * the installments of an event. Exactly one of the two is always set.
     */
    planId: text("plan_id"),
    /** What the plan is for. Set only when there is no event to name it. */
    description: text("description"),
    /**
     * What the money is for, carried to the transaction the payment creates.
     * Null falls back to the organization's default category.
     */
    categoryId: text("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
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
    index("event_installments_customerId_idx").on(table.customerId),
    index("event_installments_categoryId_idx").on(table.categoryId),
    index("event_installments_organizationId_planId_idx").on(
      table.organizationId,
      table.planId
    ),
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
    category: one(categories, {
      fields: [eventInstallments.categoryId],
      references: [categories.id],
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
