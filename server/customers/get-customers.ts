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
import type { PgColumn } from "drizzle-orm/pg-core"

import { db } from "@/lib/db"
import {
  customerDocuments,
  customers,
  eventInstallments,
  events,
  transactions,
} from "@/lib/db/schema"
import { normalizeDocument } from "@/lib/validators/user-data"

import { requireCustomerAccess } from "./customer-access"
import {
  type CustomerListItem,
  getCustomersSchema,
  type GetCustomersInput,
  type PaginatedResult,
} from "./customer-schema"

function ilikeContains(column: PgColumn, value: string) {
  const pattern = `%${value.replace(/[!%_]/g, "!$&")}%`
  return sql`unaccent(${column}) ilike unaccent(${pattern}) escape '!'`
}

// Session timezone is UTC; due dates are calendar dates in America/Sao_Paulo.
const saoPauloToday = sql`(now() at time zone 'America/Sao_Paulo')::date`

function unpaidInstallmentExists(args: {
  organizationId: string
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
          eq(eventInstallments.customerId, customers.id),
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
      ilikeContains(customers.name, search),
      ilikeContains(customers.email, search),
    ]

    if (phoneSearch) {
      searchFilters.push(ilikeContains(customers.phone, phoneSearch))
    }

    if (documentSearch) {
      searchFilters.push(ilikeContains(customers.document, documentSearch))
    }

    const searchFilter = or(...searchFilters)

    if (searchFilter) {
      filters.push(searchFilter)
    }
  }

  const hasOpenInstallmentsExists = unpaidInstallmentExists({
    organizationId: context.data.organizationId,
  })
  const hasOverdueInstallmentsExists = unpaidInstallmentExists({
    organizationId: context.data.organizationId,
    overdueOnly: true,
  })

  if (status === "open") {
    filters.push(hasOpenInstallmentsExists)
  }

  if (status === "overdue") {
    filters.push(hasOverdueInstallmentsExists)
  }

  const where = and(...filters)
  const hasDocuments = sql<boolean>`${exists(
    db
      .select({ id: customerDocuments.id })
      .from(customerDocuments)
      .where(
        and(
          eq(customerDocuments.organizationId, context.data.organizationId),
          eq(customerDocuments.customerId, customers.id)
        )
      )
  )}`
  const hasOpenInstallments = sql<boolean>`${hasOpenInstallmentsExists}`
  const hasOverdueInstallments = sql<boolean>`${hasOverdueInstallmentsExists}`

  const [rows, totalRows] = await Promise.all([
    db
      .select({
        ...getTableColumns(customers),
        hasDocuments,
        hasOpenInstallments,
        hasOverdueInstallments,
      })
      .from(customers)
      .where(where)
      .orderBy(
        ...(sort === "created"
          ? [desc(customers.createdAt), asc(customers.name)]
          : [asc(customers.name), desc(customers.createdAt)]),
        desc(customers.id)
      )
      .limit(limit)
      .offset((page - 1) * limit),
    db.select({ total: count() }).from(customers).where(where),
  ])

  return {
    data: rows,
    total: totalRows[0]?.total ?? 0,
  }
}
