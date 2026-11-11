"use server"

import { and, count, eq } from "drizzle-orm"

import { parseOrganizationImport } from "@/lib/import"
import { db } from "@/lib/db"
import {
  categories,
  customers,
  events,
  organizationSettings,
  organizations,
  transactions,
} from "@/lib/db/schema"
import { getAuditActor } from "@/server/audit/get-audit-actor"
import { tryRecordAuditLog } from "@/server/audit/record-audit-log"
import { publishRealtime } from "@/server/realtime/publish-realtime"

import { requireOrganizationImportAccess } from "./require-import-access"

export type ImportOrganizationResult = {
  customers: number
  events: number
  transactions: number
}

// Postgres caps one statement at 65,535 bind parameters; 1,000 rows keeps the
// widest table (~13 columns) far below it.
const INSERT_BATCH_SIZE = 1000

function chunk<T>(rows: T[]): T[][] {
  const batches: T[][] = []

  for (let index = 0; index < rows.length; index += INSERT_BATCH_SIZE) {
    batches.push(rows.slice(index, index + INSERT_BATCH_SIZE))
  }

  return batches
}

function emptyOrganizationMessage() {
  return "A empresa já possui clientes, eventos ou transações. A importação só é permitida em uma empresa vazia."
}

function missingDefaultCategoryMessage() {
  return "Não há uma categoria padrão"
}

export async function importOrganization(
  input: unknown
): Promise<{ data: ImportOrganizationResult } | { error: string }> {
  // Access first: the payload is public until the caller is known to be the
  // owner, and parsing it is the expensive part.
  const context = await requireOrganizationImportAccess()

  if ("error" in context) {
    return { error: context.error }
  }

  const parsed = parseOrganizationImport(input)

  if (!parsed.data) {
    return {
      error: parsed.errors.join("\n"),
    }
  }

  const actor = await getAuditActor(context.data.member.role)

  if ("error" in actor) {
    return actor
  }

  const organizationId = context.data.organizationId
  const [organization] = await db
    .select({ name: organizations.name })
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1)
  const now = new Date()

  try {
    await db.transaction(async (tx) => {
      await tx
        .select({ organizationId: organizationSettings.organizationId })
        .from(organizationSettings)
        .where(eq(organizationSettings.organizationId, organizationId))
        .for("update")
        .limit(1)

      const [customerCount] = await tx
        .select({ value: count() })
        .from(customers)
        .where(eq(customers.organizationId, organizationId))

      const [eventCount] = await tx
        .select({ value: count() })
        .from(events)
        .where(eq(events.organizationId, organizationId))

      const [transactionCount] = await tx
        .select({ value: count() })
        .from(transactions)
        .where(eq(transactions.organizationId, organizationId))

      if (
        (customerCount?.value ?? 0) > 0 ||
        (eventCount?.value ?? 0) > 0 ||
        (transactionCount?.value ?? 0) > 0
      ) {
        throw new Error(emptyOrganizationMessage())
      }

      for (const batch of chunk(parsed.data.customers)) {
        await tx.insert(customers).values(
          batch.map((customer) => ({
            id: customer.id,
            organizationId,
            name: customer.name,
            email: customer.email,
            phone: customer.phone,
            document: customer.document,
            notes: customer.notes,
            createdAt: now,
            updatedAt: now,
          }))
        )
      }

      for (const batch of chunk(parsed.data.events)) {
        await tx.insert(events).values(
          batch.map((event) => ({
            id: event.id,
            organizationId,
            customerId: event.customerId,
            title: event.title,
            description: event.description,
            start: event.start,
            end: event.end,
            allDay: event.allDay,
            tone: event.tone,
            canceledAt: event.canceledAt,
            createdAt: now,
            updatedAt: now,
          }))
        )
      }

      if (parsed.data.transactions.length > 0) {
        const hasEventPayments = parsed.data.transactions.some(
          (transaction) => transaction.eventId !== null
        )

        let defaultCategoryId: string | null = null

        if (hasEventPayments) {
          const [defaultCategory] = await tx
            .select({ id: categories.id })
            .from(categories)
            .where(
              and(
                eq(categories.organizationId, organizationId),
                eq(categories.isDefault, true)
              )
            )
            .limit(1)

          if (!defaultCategory) {
            throw new Error(missingDefaultCategoryMessage())
          }

          defaultCategoryId = defaultCategory.id
        }

        for (const batch of chunk(parsed.data.transactions)) {
          await tx.insert(transactions).values(
            batch.map((transaction) => ({
              id: transaction.id,
              organizationId,
              type: transaction.type,
              paymentMethod: transaction.paymentMethod,
              description: transaction.description,
              occurredOn: transaction.occurredOn,
              amount: transaction.amount,
              categoryId:
                transaction.eventId !== null ? defaultCategoryId : null,
              eventId: transaction.eventId,
              createdByUserId: context.data.userId,
              createdAt: now,
              updatedAt: now,
            }))
          )
        }
      }
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)

    if (
      message === emptyOrganizationMessage() ||
      message === missingDefaultCategoryMessage()
    ) {
      return { error: message }
    }

    return { error: "Não foi possível importar os dados" }
  }

  const counts = {
    customers: parsed.data.customers.length,
    events: parsed.data.events.length,
    transactions: parsed.data.transactions.length,
  }

  await tryRecordAuditLog({
    organizationId,
    actor,
    action: "organization.import",
    entityType: "organization",
    entityId: organizationId,
    entityLabel: organization?.name ?? "Importação",
    previous: null,
    next: counts,
  })

  publishRealtime({
    organizationId,
    topics: ["events", "transactions"],
  })

  return { data: counts }
}
