import { relations, sql } from "drizzle-orm"
import {
  boolean,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core"

import { createConfirmationToken } from "@/lib/confirmations/token"

import { organizations } from "./auth"
import { customers } from "./customers"

export const events = pgTable(
  "events",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    customerId: text("customer_id").references(() => customers.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    description: text("description"),
    start: timestamp("start_at", { withTimezone: true }).notNull(),
    end: timestamp("end_at", { withTimezone: true }).notNull(),
    allDay: boolean("all_day").default(false).notNull(),
    tone: text("tone").notNull(),
    /** Groups the sessions sold together as one package. Null for a loose event. */
    seriesId: text("series_id"),
    waitingAt: timestamp("waiting_at", { withTimezone: true }),
    canceledAt: timestamp("canceled_at", { withTimezone: true }),
    /** Opaque token for the public /confirmar/<token> route. */
    confirmationToken: text("confirmation_token")
      .notNull()
      .$defaultFn(createConfirmationToken),
    /** When the event was confirmed. Null until then. */
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    /** "customer" or "organization". Always null when confirmedAt is null. */
    confirmedBy: text("confirmed_by"),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("events_organizationId_idx").on(table.organizationId),
    index("events_organizationId_start_idx").on(
      table.organizationId,
      table.start
    ),
    // Lets `end_at > from` bound the agenda window; the agenda never lists
    // canceled events, so they stay out of the index.
    index("events_organizationId_end_active_idx")
      .on(table.organizationId, table.end)
      .where(sql`${table.canceledAt} is null`),
    index("events_customerId_idx").on(table.customerId),
    uniqueIndex("events_confirmationToken_idx").on(table.confirmationToken),
    index("events_organizationId_seriesId_idx").on(
      table.organizationId,
      table.seriesId
    ),
    index("events_search_title_idx").using(
      "gin",
      sql`lower(public.immutable_unaccent(${table.title})) gin_trgm_ops`
    ),
    index("events_search_description_idx").using(
      "gin",
      sql`lower(public.immutable_unaccent(${table.description})) gin_trgm_ops`
    ),
  ]
)

export type CalendarEventRecord = typeof events.$inferSelect

export const eventsRelations = relations(events, ({ one }) => ({
  organization: one(organizations, {
    fields: [events.organizationId],
    references: [organizations.id],
  }),
  customer: one(customers, {
    fields: [events.customerId],
    references: [customers.id],
  }),
}))
