import { relations, sql } from "drizzle-orm"
import {
  date,
  index,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core"

import { organizations, users } from "./auth"
import { categories } from "./categories"
import { customers } from "./customers"
import { eventInstallments } from "./event-installments"
import { events } from "./events"

export const transactionType = pgEnum("transaction_type", ["INCOME", "EXPENSE"])

export const paymentMethod = pgEnum("payment_method", [
  "CASH",
  "CREDIT_CARD",
  "DEBIT_CARD",
  "PIX",
  "TRANSFER",
  "OTHER",
])

export const transactions = pgTable(
  "transactions",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    type: transactionType("type").notNull(),
    paymentMethod: paymentMethod("payment_method"),
    description: text("description").notNull(),
    occurredOn: date("occurred_on", { mode: "string" }).notNull(),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    categoryId: text("category_id").references(() => categories.id, {
      onDelete: "restrict",
    }),
    eventId: text("event_id").references(() => events.id, {
      onDelete: "cascade",
    }),
    /**
     * Set only for a payment booked straight on a customer. A payment behind an
     * event reaches its customer through `events.customerId` instead.
     *
     * Nulled rather than cascaded when the customer goes, the way an event
     * releases its own `customerId`: the money was received, and deleting a
     * customer must not rewrite what the organization earned.
     */
    customerId: text("customer_id").references(() => customers.id, {
      onDelete: "set null",
    }),
    installmentId: text("installment_id").references(
      () => eventInstallments.id,
      {
        onDelete: "set null",
      }
    ),
    createdByUserId: text("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    // Read backwards for the list's ORDER BY, so a page reads the index in
    // order. A `.desc()` column would be DESC NULLS LAST, which it cannot use.
    index("transactions_organizationId_occurredOn_createdAt_id_idx").on(
      table.organizationId,
      table.occurredOn,
      table.createdAt,
      table.id
    ),
    index("transactions_organizationId_type_idx").on(
      table.organizationId,
      table.type
    ),
    index("transactions_organizationId_categoryId_idx").on(
      table.organizationId,
      table.categoryId
    ),
    index("transactions_organizationId_eventId_idx").on(
      table.organizationId,
      table.eventId
    ),
    index("transactions_organizationId_customerId_idx").on(
      table.organizationId,
      table.customerId
    ),
    // FK-led indexes: the org-led ones above cannot serve the referential
    // actions (SET NULL / CASCADE / RESTRICT) that filter by these columns alone.
    index("transactions_customerId_idx").on(table.customerId),
    index("transactions_categoryId_idx").on(table.categoryId),
    index("transactions_eventId_idx").on(table.eventId),
    index("transactions_createdByUserId_idx").on(table.createdByUserId),
    uniqueIndex("transactions_installment_id_uidx").on(table.installmentId),
    index("transactions_search_description_idx").using(
      "gin",
      sql`lower(public.immutable_unaccent(${table.description})) gin_trgm_ops`
    ),
  ]
)

export type Transaction = typeof transactions.$inferSelect
export type TransactionType = (typeof transactionType.enumValues)[number]
export type PaymentMethod = (typeof paymentMethod.enumValues)[number]

export const transactionsRelations = relations(transactions, ({ one }) => ({
  organization: one(organizations, {
    fields: [transactions.organizationId],
    references: [organizations.id],
  }),
  category: one(categories, {
    fields: [transactions.categoryId],
    references: [categories.id],
  }),
  event: one(events, {
    fields: [transactions.eventId],
    references: [events.id],
  }),
  customer: one(customers, {
    fields: [transactions.customerId],
    references: [customers.id],
  }),
  installment: one(eventInstallments, {
    fields: [transactions.installmentId],
    references: [eventInstallments.id],
  }),
  createdBy: one(users, {
    fields: [transactions.createdByUserId],
    references: [users.id],
  }),
}))
