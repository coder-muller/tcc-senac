import { relations, sql } from "drizzle-orm"
import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core"

import { organizations } from "./auth"

export const customers = pgTable(
  "customers",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    document: text("document"),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("customers_organizationId_idx").on(table.organizationId),
    index("customers_organizationId_name_idx").on(
      table.organizationId,
      table.name
    ),
    index("customers_organizationId_createdAt_idx").on(
      table.organizationId,
      table.createdAt
    ),
    // The finder matches anywhere inside the value, which btree cannot answer;
    // the expression mirrors what the query normalizes to, or the index is
    // never consulted.
    index("customers_search_name_idx").using(
      "gin",
      sql`lower(public.immutable_unaccent(${table.name})) gin_trgm_ops`
    ),
    index("customers_search_email_idx").using(
      "gin",
      sql`lower(public.immutable_unaccent(${table.email})) gin_trgm_ops`
    ),
    index("customers_search_phone_idx").using(
      "gin",
      sql`lower(public.immutable_unaccent(${table.phone})) gin_trgm_ops`
    ),
    index("customers_search_document_idx").using(
      "gin",
      sql`lower(public.immutable_unaccent(${table.document})) gin_trgm_ops`
    ),
  ]
)

export type Customer = typeof customers.$inferSelect

export const customersRelations = relations(customers, ({ one }) => ({
  organization: one(organizations, {
    fields: [customers.organizationId],
    references: [organizations.id],
  }),
}))
