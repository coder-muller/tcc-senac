/**
 * Fills an organization with a demo history: five years of a premium auto
 * detailing shop, plus the next couple of months of bookings.
 *
 * Usage: bun scripts/seed-demo-data.ts <organizationId> [--reset]
 *
 * The script writes straight to the database in a single transaction. It does
 * not record audit entries and does not call `publishRealtime`: that rule
 * covers mutations arriving through a request, and the broadcaster is
 * in-process, so a publish from a CLI would reach nothing.
 */

import { and, count, eq } from "drizzle-orm"

import { db } from "@/lib/db"
import {
  categories,
  customerDocuments,
  customerHistory,
  customers,
  eventInstallments,
  events,
  members,
  organizationSettings,
  organizations,
  transactions,
} from "@/lib/db/schema"
import { toBRLAmountString } from "@/lib/formatters"
import {
  DEFAULT_CATEGORY_NAME,
  DEFAULT_CATEGORY_NAMES,
} from "@/server/categories/category-schema"

import { buildExpenses, type ExpenseMonth } from "./seed/expenses"
import { buildTimeline } from "./seed/events"
import { buildHistory } from "./seed/history"
import { buildPayments, revenueByMonth } from "./seed/payments"
import { dayToDateValue, type CalendarDay } from "./seed/schedule"

/** Postgres caps bind parameters per statement, so rows go in batches. */
const INSERT_CHUNK = 400

function fail(message: string): never {
  console.error(`✗ ${message}`)
  process.exit(1)
}

function parseArgs() {
  const args = process.argv.slice(2)
  const organizationId = args.find((arg) => !arg.startsWith("--"))
  const reset = args.includes("--reset")
  const unknown = args.filter(
    (arg) => arg.startsWith("--") && arg !== "--reset"
  )

  if (!organizationId) {
    fail("Informe o id da organização: bun scripts/seed-demo-data.ts <id>")
  }

  if (unknown.length > 0) {
    fail(`Opção desconhecida: ${unknown.join(", ")}`)
  }

  return { organizationId, reset }
}

async function chunkedInsert<T>(
  rows: readonly T[],
  write: (batch: T[]) => Promise<unknown>
) {
  for (let index = 0; index < rows.length; index += INSERT_CHUNK) {
    await write(rows.slice(index, index + INSERT_CHUNK))
  }
}

function monthsBetween(from: CalendarDay, to: CalendarDay): CalendarDay[] {
  const months: CalendarDay[] = []
  const span = (to.year - from.year) * 12 + (to.month - from.month)

  for (let offset = 0; offset <= span; offset += 1) {
    const anchor = new Date(Date.UTC(from.year, from.month - 1 + offset, 1))

    months.push({
      year: anchor.getUTCFullYear(),
      month: anchor.getUTCMonth() + 1,
      day: 1,
    })
  }

  return months
}

function monthKey(month: CalendarDay): string {
  return `${month.year}-${String(month.month).padStart(2, "0")}`
}

async function main() {
  const { organizationId, reset } = parseArgs()

  const [organization] = await db
    .select({ id: organizations.id, name: organizations.name })
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1)

  if (!organization) {
    fail(`Organização ${organizationId} não encontrada`)
  }

  const [existing] = await db
    .select({ value: count() })
    .from(customers)
    .where(eq(customers.organizationId, organizationId))
  const [existingEvents] = await db
    .select({ value: count() })
    .from(events)
    .where(eq(events.organizationId, organizationId))
  const [existingTransactions] = await db
    .select({ value: count() })
    .from(transactions)
    .where(eq(transactions.organizationId, organizationId))

  const populated =
    (existing?.value ?? 0) > 0 ||
    (existingEvents?.value ?? 0) > 0 ||
    (existingTransactions?.value ?? 0) > 0

  if (populated && !reset) {
    fail(
      `A organização "${organization.name}" já possui dados. Use --reset para apagá-los e gerar de novo.`
    )
  }

  if (reset) {
    const [documents] = await db
      .select({ value: count() })
      .from(customerDocuments)
      .where(eq(customerDocuments.organizationId, organizationId))

    if ((documents?.value ?? 0) > 0) {
      fail(
        "A organização possui documentos de clientes. Remova-os pelo app antes de usar --reset, para não deixar arquivos órfãos no storage."
      )
    }
  }

  const [owner] = await db
    .select({ userId: members.userId })
    .from(members)
    .where(
      and(eq(members.organizationId, organizationId), eq(members.role, "owner"))
    )
    .limit(1)

  const timeline = buildTimeline(new Date())
  const payments = buildPayments(timeline.events, timeline.today)
  const regulars = new Set(
    timeline.customers.regulars().map((customer) => customer.id)
  )
  const history = buildHistory(timeline.events, regulars)

  const revenue = revenueByMonth(payments.incomes)
  const expenseMonths: ExpenseMonth[] = monthsBetween(
    timeline.startDay,
    timeline.today
  ).map((month) => {
    const previous = new Date(Date.UTC(month.year, month.month - 2, 1))

    return {
      month,
      revenueCents: revenue.get(monthKey(month)) ?? 0,
      previousRevenueCents:
        revenue.get(
          monthKey({
            year: previous.getUTCFullYear(),
            month: previous.getUTCMonth() + 1,
            day: 1,
          })
        ) ?? 0,
      factor: timeline.index.factorAt(month),
      cutoff: dayToDateValue(timeline.today),
    }
  })

  const expenses = buildExpenses(
    expenseMonths.filter((entry) => entry.revenueCents > 0)
  )
  const now = new Date()

  await db.transaction(async (tx) => {
    if (reset) {
      await tx
        .delete(transactions)
        .where(eq(transactions.organizationId, organizationId))
      await tx
        .delete(eventInstallments)
        .where(eq(eventInstallments.organizationId, organizationId))
      await tx.delete(events).where(eq(events.organizationId, organizationId))
      await tx
        .delete(customerHistory)
        .where(eq(customerHistory.organizationId, organizationId))
      await tx
        .delete(customers)
        .where(eq(customers.organizationId, organizationId))
    }

    const existingCategories = await tx
      .select({ id: categories.id, name: categories.name })
      .from(categories)
      .where(eq(categories.organizationId, organizationId))

    const missing = DEFAULT_CATEGORY_NAMES.filter(
      (name) => !existingCategories.some((category) => category.name === name)
    )

    if (missing.length > 0) {
      const created = await tx
        .insert(categories)
        .values(
          missing.map((name) => ({
            id: crypto.randomUUID(),
            organizationId,
            name,
            isDefault:
              name === DEFAULT_CATEGORY_NAME && existingCategories.length === 0,
            createdAt: now,
            updatedAt: now,
          }))
        )
        .returning({ id: categories.id, name: categories.name })

      existingCategories.push(...created)
    }

    const categoryByName = new Map(
      existingCategories.map((category) => [category.name, category.id])
    )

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
      throw new Error(
        "A organização não tem categoria padrão. Marque uma em Configurações antes de rodar o seed."
      )
    }

    // Overlapping blocks are the point of a three-person shop, and the app
    // refuses to touch them while this is off.
    await tx
      .insert(organizationSettings)
      .values({
        organizationId,
        eventOverlapAllowed: true,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: organizationSettings.organizationId,
        set: { eventOverlapAllowed: true, updatedAt: now },
      })

    await chunkedInsert(timeline.customers.all(), (batch) =>
      tx.insert(customers).values(
        batch.map((customer) => ({
          id: customer.id,
          organizationId,
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          document: customer.document,
          notes: customer.notes,
          createdAt: customer.createdAt,
          updatedAt: customer.createdAt,
        }))
      )
    )

    await chunkedInsert(timeline.events, (batch) =>
      tx.insert(events).values(
        batch.map((event) => ({
          id: event.id,
          organizationId,
          customerId: event.customer.id,
          title: event.customer.name,
          description: event.description,
          start: event.start,
          end: event.end,
          allDay: false,
          tone: event.tone,
          canceledAt: event.canceledAt,
          createdAt: event.createdAt,
          updatedAt: event.createdAt,
        }))
      )
    )

    await chunkedInsert(payments.installments, (batch) =>
      tx.insert(eventInstallments).values(
        batch.map((installment) => ({
          id: installment.id,
          organizationId,
          eventId: installment.eventId,
          customerId: installment.customerId,
          number: installment.number,
          totalCount: installment.totalCount,
          dueDate: installment.dueDate,
          amount: toBRLAmountString(installment.amountCents),
          createdAt: installment.createdAt,
          updatedAt: installment.createdAt,
        }))
      )
    )

    await chunkedInsert(payments.incomes, (batch) =>
      tx.insert(transactions).values(
        batch.map((income) => ({
          id: income.id,
          organizationId,
          type: "INCOME" as const,
          paymentMethod: income.paymentMethod,
          description: income.description,
          occurredOn: income.occurredOn,
          amount: toBRLAmountString(income.amountCents),
          categoryId: defaultCategory.id,
          eventId: income.eventId,
          installmentId: income.installmentId,
          createdByUserId: owner?.userId ?? null,
          createdAt: income.createdAt,
          updatedAt: income.createdAt,
        }))
      )
    )

    await chunkedInsert(expenses, (batch) =>
      tx.insert(transactions).values(
        batch.map((expense) => ({
          id: expense.id,
          organizationId,
          type: "EXPENSE" as const,
          paymentMethod: expense.paymentMethod,
          description: expense.description,
          occurredOn: expense.occurredOn,
          amount: toBRLAmountString(expense.amountCents),
          categoryId: categoryByName.get(expense.category) ?? null,
          eventId: null,
          installmentId: null,
          createdByUserId: owner?.userId ?? null,
          createdAt: expense.createdAt,
          updatedAt: expense.createdAt,
        }))
      )
    )

    await chunkedInsert(history, (batch) =>
      tx.insert(customerHistory).values(
        batch.map((entry) => ({
          id: entry.id,
          organizationId,
          customerId: entry.customerId,
          description: entry.description,
          occurredOn: entry.occurredOn,
          createdByUserId: owner?.userId ?? null,
          createdAt: entry.createdAt,
          updatedAt: entry.createdAt,
        }))
      )
    )
  })

  const unpaid = payments.installments.filter(
    (installment) =>
      !payments.incomes.some(
        (income) => income.installmentId === installment.id
      )
  )
  const overdue = unpaid.filter(
    (installment) => installment.dueDate < dayToDateValue(timeline.today)
  )

  console.log(`✓ ${organization.name}`)
  console.log(
    `  período           ${dayToDateValue(timeline.startDay)} → ${dayToDateValue(timeline.today)}`
  )
  console.log(`  clientes          ${timeline.customers.all().length}`)
  console.log(
    `  eventos           ${timeline.events.length} (${timeline.events.filter((event) => !event.past).length} futuros, ${timeline.events.filter((event) => event.canceledAt).length} cancelados)`
  )
  console.log(
    `  parcelas          ${payments.installments.length} (${unpaid.length} em aberto, ${overdue.length} vencidas)`
  )
  console.log(
    `  transações        ${payments.incomes.length} receitas, ${expenses.length} despesas`
  )
  console.log(`  histórico         ${history.length} registros`)
}

await main()
process.exit(0)
