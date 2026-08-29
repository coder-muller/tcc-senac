"use server"

import { count, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import { customers, events, transactions } from "@/lib/db/schema"

import { requireOrganizationImportAccess } from "./require-import-access"

export type OrganizationImportStatus = {
  isEmpty: boolean
  customers: number
  events: number
  transactions: number
}

export async function getOrganizationImportStatus(): Promise<
  { data: OrganizationImportStatus } | { error: string }
> {
  const context = await requireOrganizationImportAccess()

  if ("error" in context) {
    return { error: context.error }
  }

  const organizationId = context.data.organizationId

  const [customerCount] = await db
    .select({ value: count() })
    .from(customers)
    .where(eq(customers.organizationId, organizationId))

  const [eventCount] = await db
    .select({ value: count() })
    .from(events)
    .where(eq(events.organizationId, organizationId))

  const [transactionCount] = await db
    .select({ value: count() })
    .from(transactions)
    .where(eq(transactions.organizationId, organizationId))

  const customersTotal = customerCount?.value ?? 0
  const eventsTotal = eventCount?.value ?? 0
  const transactionsTotal = transactionCount?.value ?? 0

  return {
    data: {
      isEmpty:
        customersTotal === 0 && eventsTotal === 0 && transactionsTotal === 0,
      customers: customersTotal,
      events: eventsTotal,
      transactions: transactionsTotal,
    },
  }
}
