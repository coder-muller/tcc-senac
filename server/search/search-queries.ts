import { and, desc, eq, or, sql, type SQL } from "drizzle-orm"

import { db } from "@/lib/db"
import {
  categories,
  customerDocuments,
  customerHistory,
  customers,
  events,
  members,
  transactions,
  users,
} from "@/lib/db/schema"
import { hrefWithPeriod } from "@/lib/finances/period"
import { formatBRL } from "@/lib/formatters"

import type { SearchGroupResult, SearchHit } from "./search-schema"
import { searchContains } from "./search-term"

export type SearchQueryArgs = {
  organizationId: string
  term: string
  limit: number
  offset: number
}

/** Counting in the same statement keeps a group to one round trip; the window
 *  runs over the matched set, so it is the work the count would have done. */
const totalOver = sql<number>`count(*) over ()`.mapWith(Number)

/** Calendar dates in this app are São Paulo dates — the same assumption the
 *  installment queries make — so the day a result links to is resolved in the
 *  database rather than in whichever timezone the server happens to run. */
const saoPaulo = (column: SQL | ReturnType<typeof sql>) =>
  sql<string>`to_char(${column} at time zone 'America/Sao_Paulo', 'YYYY-MM-DD')`

function shape<T extends { total: number }>(
  rows: T[],
  toHit: (row: T) => SearchHit,
  key: SearchGroupResult["key"]
): SearchGroupResult {
  return {
    key,
    total: rows[0]?.total ?? 0,
    items: rows.map(toHit),
  }
}

function dateLabel(value: string) {
  const [year, month, day] = value.split("-")
  return `${day}/${month}/${year}`
}

export async function searchCustomers({
  organizationId,
  term,
  limit,
  offset,
}: SearchQueryArgs): Promise<SearchGroupResult> {
  const rows = await db
    .select({
      id: customers.id,
      name: customers.name,
      email: customers.email,
      phone: customers.phone,
      document: customers.document,
      total: totalOver,
    })
    .from(customers)
    .where(
      and(
        eq(customers.organizationId, organizationId),
        or(
          searchContains(customers.name, term),
          searchContains(customers.email, term),
          searchContains(customers.phone, term),
          searchContains(customers.document, term)
        )
      )
    )
    .orderBy(customers.name, customers.id)
    .limit(limit)
    .offset(offset)

  return shape(
    rows,
    (row) => ({
      id: row.id,
      title: row.name,
      subtitle: row.email ?? row.phone ?? row.document,
      meta: null,
      href: `/customers/${row.id}`,
    }),
    "customers"
  )
}

export async function searchEvents({
  organizationId,
  term,
  limit,
  offset,
}: SearchQueryArgs): Promise<SearchGroupResult> {
  const day = saoPaulo(sql`${events.start}`)

  const rows = await db
    .select({
      id: events.id,
      title: events.title,
      description: events.description,
      customerName: customers.name,
      day,
      total: totalOver,
    })
    .from(events)
    .leftJoin(customers, eq(customers.id, events.customerId))
    .where(
      and(
        eq(events.organizationId, organizationId),
        or(
          searchContains(events.title, term),
          searchContains(events.description, term)
        )
      )
    )
    .orderBy(desc(events.start), events.id)
    .limit(limit)
    .offset(offset)

  return shape(
    rows,
    (row) => ({
      id: row.id,
      title: row.title,
      // Most events are titled after the customer, and repeating the name
      // under itself says nothing.
      subtitle:
        row.customerName && row.customerName !== row.title
          ? row.customerName
          : row.description,
      meta: dateLabel(row.day),
      href: `/calendar?view=day&date=${row.day}`,
    }),
    "events"
  )
}

export async function searchTransactions({
  organizationId,
  term,
  limit,
  offset,
}: SearchQueryArgs): Promise<SearchGroupResult> {
  const rows = await db
    .select({
      id: transactions.id,
      description: transactions.description,
      amount: transactions.amount,
      type: transactions.type,
      occurredOn: transactions.occurredOn,
      categoryName: categories.name,
      total: totalOver,
    })
    .from(transactions)
    .leftJoin(categories, eq(categories.id, transactions.categoryId))
    .where(
      and(
        eq(transactions.organizationId, organizationId),
        searchContains(transactions.description, term)
      )
    )
    .orderBy(desc(transactions.occurredOn), desc(transactions.id))
    .limit(limit)
    .offset(offset)

  return shape(
    rows,
    (row) => {
      // The list is scoped to a period, so a link carrying only the term would
      // land on a month that does not hold the transaction.
      const period = { from: row.occurredOn, to: row.occurredOn }
      const base = hrefWithPeriod("/finances", period)
      const separator = base.includes("?") ? "&" : "?"
      const amount = formatBRL(row.amount)

      return {
        id: row.id,
        title: row.description,
        subtitle: row.categoryName ?? dateLabel(row.occurredOn),
        meta: row.type === "EXPENSE" ? `- ${amount}` : amount,
        href: `${base}${separator}q=${encodeURIComponent(row.description)}`,
      }
    },
    "transactions"
  )
}

export async function searchHistory({
  organizationId,
  term,
  limit,
  offset,
}: SearchQueryArgs): Promise<SearchGroupResult> {
  const rows = await db
    .select({
      id: customerHistory.id,
      description: customerHistory.description,
      occurredOn: customerHistory.occurredOn,
      customerId: customerHistory.customerId,
      customerName: customers.name,
      total: totalOver,
    })
    .from(customerHistory)
    .innerJoin(customers, eq(customers.id, customerHistory.customerId))
    .where(
      and(
        eq(customerHistory.organizationId, organizationId),
        searchContains(customerHistory.description, term)
      )
    )
    .orderBy(desc(customerHistory.occurredOn), desc(customerHistory.id))
    .limit(limit)
    .offset(offset)

  return shape(
    rows,
    (row) => ({
      id: row.id,
      title: row.description,
      subtitle: row.customerName,
      meta: dateLabel(row.occurredOn),
      href: `/customers/${row.customerId}?tab=history`,
    }),
    "history"
  )
}

export async function searchDocuments({
  organizationId,
  term,
  limit,
  offset,
}: SearchQueryArgs): Promise<SearchGroupResult> {
  const rows = await db
    .select({
      id: customerDocuments.id,
      label: customerDocuments.label,
      originalName: customerDocuments.originalName,
      customerId: customerDocuments.customerId,
      customerName: customers.name,
      total: totalOver,
    })
    .from(customerDocuments)
    .innerJoin(customers, eq(customers.id, customerDocuments.customerId))
    .where(
      and(
        eq(customerDocuments.organizationId, organizationId),
        or(
          searchContains(customerDocuments.label, term),
          searchContains(customerDocuments.originalName, term)
        )
      )
    )
    .orderBy(desc(customerDocuments.createdAt), desc(customerDocuments.id))
    .limit(limit)
    .offset(offset)

  return shape(
    rows,
    (row) => ({
      id: row.id,
      title: row.label,
      subtitle: row.customerName,
      meta: null,
      href: `/customers/${row.customerId}?tab=documents`,
    }),
    "documents"
  )
}

export async function searchCategories({
  organizationId,
  term,
  limit,
  offset,
}: SearchQueryArgs): Promise<SearchGroupResult> {
  const rows = await db
    .select({
      id: categories.id,
      name: categories.name,
      total: totalOver,
    })
    .from(categories)
    .where(
      and(
        eq(categories.organizationId, organizationId),
        searchContains(categories.name, term)
      )
    )
    .orderBy(categories.name, categories.id)
    .limit(limit)
    .offset(offset)

  return shape(
    rows,
    (row) => ({
      id: row.id,
      title: row.name,
      subtitle: null,
      meta: null,
      // The settings page reads ?q=, so the row you picked is the row the
      // table opens on rather than one of many to find again.
      href: `/settings/categories?q=${encodeURIComponent(row.name)}`,
    }),
    "categories"
  )
}

const ROLE_LABEL: Record<string, string> = {
  owner: "Proprietário",
  admin: "Administrador",
  member: "Membro",
}

export async function searchMembers({
  organizationId,
  term,
  limit,
  offset,
}: SearchQueryArgs): Promise<SearchGroupResult> {
  const rows = await db
    .select({
      id: members.id,
      name: users.name,
      email: users.email,
      role: members.role,
      total: totalOver,
    })
    .from(members)
    .innerJoin(users, eq(users.id, members.userId))
    .where(
      and(
        eq(members.organizationId, organizationId),
        or(searchContains(users.name, term), searchContains(users.email, term))
      )
    )
    .orderBy(users.name, members.id)
    .limit(limit)
    .offset(offset)

  return shape(
    rows,
    (row) => ({
      id: row.id,
      title: row.name,
      subtitle: row.email,
      meta: ROLE_LABEL[row.role] ?? row.role,
      href: "/settings/members",
    }),
    "members"
  )
}
