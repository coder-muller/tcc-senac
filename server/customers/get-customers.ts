"use server"

import { and, asc, count, desc, eq, or, sql } from "drizzle-orm"
import type { PgColumn } from "drizzle-orm/pg-core"

import { db } from "@/lib/db"
import { customers, type Customer } from "@/lib/db/schema"
import { normalizeDocument } from "@/lib/validators/user-data"

import { requireCustomerAccess } from "./customer-access"
import {
  getCustomersSchema,
  type GetCustomersInput,
  type PaginatedResult,
} from "./customer-schema"

function ilikeContains(column: PgColumn, value: string) {
  const pattern = `%${value.replace(/[!%_]/g, "!$&")}%`
  return sql`unaccent(${column}) ilike unaccent(${pattern}) escape '!'`
}

export async function getCustomers(
  input: GetCustomersInput
): Promise<PaginatedResult<Customer> | { error: string }> {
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

  const { search, page, limit } = result.data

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

  const where = and(...filters)

  const [rows, totalRows] = await Promise.all([
    db
      .select()
      .from(customers)
      .where(where)
      .orderBy(
        asc(customers.name),
        desc(customers.createdAt),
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
