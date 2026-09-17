import { relations, sql } from "drizzle-orm"
import {
  boolean,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core"

import { organizations } from "./auth"

export const categories = pgTable(
  "categories",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    isDefault: boolean("is_default").default(false).notNull(),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("categories_organizationId_name_idx").on(
      table.organizationId,
      table.name
    ),
    uniqueIndex("categories_organizationId_isDefault_uidx")
      .on(table.organizationId)
      .where(sql`${table.isDefault}`),
    uniqueIndex("categories_organizationId_normalizedName_uidx").on(
      table.organizationId,
      sql`lower(public.immutable_unaccent(${table.name}))`
    ),
    index("categories_search_name_idx").using(
      "gin",
      sql`lower(public.immutable_unaccent(${table.name})) gin_trgm_ops`
    ),
  ]
)

export type Category = typeof categories.$inferSelect

export const categoriesRelations = relations(categories, ({ one }) => ({
  organization: one(organizations, {
    fields: [categories.organizationId],
    references: [organizations.id],
  }),
}))
