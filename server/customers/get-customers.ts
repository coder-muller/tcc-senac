"use server"

import {
  and,
  asc,
  count,
  desc,
  exists,
  eq,
  getTableColumns,
  isNotNull,
  isNull,
  lt,
  notExists,
  or,
  sql,
} from "drizzle-orm"

import type { AnyPgColumn } from "drizzle-orm/pg-core"

import { db } from "@/lib/db"
import {
  customerDocuments,
  customers,
  eventInstallments,
  events,
  transactions,
} from "@/lib/db/schema"
import { normalizeDocument } from "@/lib/validators/user-data"
import { searchContains } from "@/server/search/search-term"

import { requireCustomerAccess } from "./customer-access"
import {
  type CustomerListItem,
  getCustomersSchema,
  type GetCustomersInput,
  type PaginatedResult,
} from "./customer-schema"

// Session timezone is UTC; due dates are calendar dates in America/Sao_Paulo.
const saoPauloToday = sql`(now() at time zone 'America/Sao_Paulo')::date`

function unpaidInstallmentExists(args: {
  organizationId: string
  customerId: AnyPgColumn
  overdueOnly?: boolean
}) {
  return exists(
    db
      .select({ id: eventInstallments.id })
      .from(eventInstallments)
      .innerJoin(
        events,
        and(
          eq(events.id, eventInstallments.eventId),
          eq(events.organizationId, eventInstallments.organizationId)
        )
      )
      .where(
        and(
          eq(eventInstallments.organizationId, args.organizationId),
          eq(eventInstallments.customerId, args.customerId),
          // A canceled session of a package is still owed.
          or(isNull(events.canceledAt), isNotNull(events.seriesId)),
          notExists(
            db
              .select({ id: transactions.id })
              .from(transactions)
              .where(
                and(
                  eq(transactions.installmentId, eventInstallments.id),
                  eq(
                    transactions.organizationId,
                    eventInstallments.organizationId
                  )
                )
              )
          ),
          args.overdueOnly
            ? lt(eventInstallments.dueDate, saoPauloToday)
            : undefined
        )
      )
  )
}

export async function getCustomers(
  input: GetCustomersInput
): Promise<PaginatedResult<CustomerListItem> | { error: string }> {
  const result = getCustomersSchema.safeParse(input)

  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Dados inválidos" }
  }

  const context = await requireCustomerAccess(
    "read",
    "Você não tem permissão para ver clientes"
  )

  if ("error" in context) {
    return { error: context.error }
  }

  const { search, page, limit, status, sort } = result.data

  const filters = [eq(customers.organizationId, context.data.organizationId)]

  if (search) {
    const phoneSearch = search.replace(/\D/g, "")
    const documentSearch = normalizeDocument(search)
    const searchFilters = [
      searchContains(customers.name, search),
      searchContains(customers.email, search),
    ]

    if (phoneSearch) {
      searchFilters.push(searchContains(customers.phone, phoneSearch))
    }

    if (documentSearch) {
      searchFilters.push(searchContains(customers.document, documentSearch))
    }

    const searchFilter = or(...searchFilters)

    if (searchFilter) {
      filters.push(searchFilter)
    }
  }

  const organizationId = context.data.organizationId

  if (status === "open") {
    filters.push(
      unpaidInstallmentExists({ organizationId, customerId: customers.id })
    )
  }

  if (status === "overdue") {
    filters.push(
      unpaidInstallmentExists({
        organizationId,
        customerId: customers.id,
        overdueOnly: true,
      })
    )
  }

  const where = and(...filters)
  const orderBy = [
    ...(sort === "created"
      ? [desc(customers.createdAt), asc(customers.name)]
      : [asc(customers.name), desc(customers.createdAt)]),
    desc(customers.id),
  ]

  // Page the ids first: the per-customer flags below are correlated
  // subqueries and would otherwise run for every customer of the organization.
  const pageRows = db
    .select(getTableColumns(customers))
    .from(customers)
    .where(where)
    .orderBy(...orderBy)
    .limit(limit)
    .offset((page - 1) * limit)
    .as("customer_page")

  const hasDocuments = sql<boolean>`${exists(
    db
      .select({ id: customerDocuments.id })
      .from(customerDocuments)
      .where(
        and(
          eq(customerDocuments.organizationId, organizationId),
          eq(customerDocuments.customerId, pageRows.id)
        )
      )
  )}`
  const hasOpenInstallments = sql<boolean>`${unpaidInstallmentExists({
    organizationId,
    customerId: pageRows.id,
  })}`
  const hasOverdueInstallments = sql<boolean>`${unpaidInstallmentExists({
    organizationId,
    customerId: pageRows.id,
    overdueOnly: true,
  })}`

  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: pageRows.id,
        organizationId: pageRows.organizationId,
        name: pageRows.name,
        email: pageRows.email,
        phone: pageRows.phone,
        document: pageRows.document,
        notes: pageRows.notes,
        createdAt: pageRows.createdAt,
        updatedAt: pageRows.updatedAt,
        hasDocuments,
        hasOpenInstallments,
        hasOverdueInstallments,
      })
      .from(pageRows)
      .orderBy(
        ...(sort === "created"
          ? [desc(pageRows.createdAt), asc(pageRows.name)]
          : [asc(pageRows.name), desc(pageRows.createdAt)]),
        desc(pageRows.id)
      ),
    db.select({ total: count() }).from(customers).where(where),
  ])

  return {
    data: rows,
    total: totalRows[0]?.total ?? 0,
  }
}
