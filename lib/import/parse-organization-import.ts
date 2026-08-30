import { addMinutes } from "date-fns"

import { createEventFormSchema } from "@/lib/calendar/event-schema"
import type { PaymentMethod, TransactionType } from "@/lib/db/schema"
import { parseTimeValue } from "@/lib/formatters"
import { createCustomerSchema } from "@/server/customers/customer-schema"
import { createEventPaymentSchema } from "@/server/events/event-payment-schema"
import { createTransactionSchema } from "@/server/transactions/transaction-schema"

import { formatImportIssues } from "./format-issues"
import {
  importOrganizationFileSchema,
  type ImportCustomerEvent,
} from "./schema"
import { parseImportInstant, zonedDateTimeToUtc } from "./timezone"

export type ParsedImportCustomer = {
  id: string
  name: string
  email: string | null
  phone: string | null
  document: string | null
  notes: string | null
}

export type ParsedImportEvent = {
  id: string
  customerId: string | null
  title: string
  description: string | null
  start: Date
  end: Date
  allDay: false
  tone: "session"
  canceledAt: Date | null
}

export type ParsedImportTransaction = {
  id: string
  type: TransactionType
  paymentMethod: PaymentMethod | null
  description: string
  occurredOn: string
  amount: string
  eventId: string | null
}

export type ParsedOrganizationImport = {
  customers: ParsedImportCustomer[]
  events: ParsedImportEvent[]
  transactions: ParsedImportTransaction[]
}

export type ParseOrganizationImportResult =
  | { data: ParsedOrganizationImport; errors: string[] }
  | { data: null; errors: string[] }

function parseDurationMinutes(value: string) {
  const parsed = parseTimeValue(value)

  if (!parsed) return null

  return parsed.hours * 60 + parsed.minutes
}

function amountFromNumber(value: number) {
  return value.toFixed(2)
}

function parseCanceledAt(value: string | null, label: string) {
  if (value === null) {
    return { canceledAt: null as Date | null, errors: [] as string[] }
  }

  const parsed = parseImportInstant(value)

  if (!parsed) {
    return {
      canceledAt: null,
      errors: [`${label}: canceledAt: Data inválida`],
    }
  }

  return { canceledAt: parsed, errors: [] as string[] }
}

function parseEventPayment(input: {
  eventId: string
  value: number
  date: string
  paymentMethod: PaymentMethod
  label: string
  canceled: boolean
}) {
  if (input.canceled) {
    return {
      errors: [
        `${input.label}: transaction: Não é possível adicionar pagamento a um evento cancelado`,
      ],
    }
  }

  const result = createEventPaymentSchema.safeParse({
    id: input.eventId,
    occurredOn: input.date,
    amount: amountFromNumber(input.value),
    paymentMethod: input.paymentMethod,
  })

  if (!result.success) {
    return {
      errors: formatImportIssues(
        `${input.label}.transaction`,
        result.error.issues
      ),
    }
  }

  return {
    payment: {
      occurredOn: result.data.occurredOn,
      amount: result.data.amount,
      paymentMethod: result.data.paymentMethod,
    },
    errors: [] as string[],
  }
}

function parseCalendarEvent(input: {
  event: ImportCustomerEvent
  eventId: string
  customerId: string | null
  title: string
  label: string
}) {
  const errors: string[] = []
  const duration = parseDurationMinutes(input.event.duration)

  if (duration === null) {
    errors.push(`${input.label}: duration: Duração inválida`)
    return { errors }
  }

  const formResult = createEventFormSchema.safeParse({
    customer: input.customerId
      ? { id: input.customerId, name: input.title }
      : null,
    title: input.title,
    description: input.event.description,
    date: input.event.date,
    endDate: input.event.date,
    allDay: false,
    startTime: input.event.time,
    duration,
    tone: "session",
  })

  if (!formResult.success) {
    errors.push(...formatImportIssues(input.label, formResult.error.issues))
    return { errors }
  }

  const start = zonedDateTimeToUtc(
    formResult.data.date,
    formResult.data.startTime
  )

  if (!start) {
    errors.push(`${input.label}: date: Horário inválido`)
    return { errors }
  }

  const canceled = parseCanceledAt(input.event.canceledAt, input.label)
  errors.push(...canceled.errors)

  if (errors.length > 0) {
    return { errors }
  }

  const parsedEvent: ParsedImportEvent = {
    id: input.eventId,
    customerId: input.customerId,
    title: formResult.data.title,
    description: formResult.data.description,
    start,
    end: addMinutes(start, formResult.data.duration),
    allDay: false,
    tone: "session",
    canceledAt: canceled.canceledAt,
  }

  return { event: parsedEvent, errors }
}

export function parseOrganizationImport(
  json: unknown
): ParseOrganizationImportResult {
  const fileResult = importOrganizationFileSchema.safeParse(json)

  if (!fileResult.success) {
    return {
      data: null,
      errors: [
        "Arquivo de importação inválido.",
        ...formatImportIssues("arquivo", fileResult.error.issues),
      ],
    }
  }

  const customers: ParsedImportCustomer[] = []
  const events: ParsedImportEvent[] = []
  const transactions: ParsedImportTransaction[] = []
  const errors: string[] = []

  for (const [index, entry] of fileResult.data.customers.entries()) {
    const customerLabel = `customers[${index}]`
    const customerResult = createCustomerSchema.safeParse({
      name: entry.name,
      email: entry.email,
      phone: entry.phone,
      document: entry.document,
      notes: entry.notes,
    })

    if (!customerResult.success) {
      errors.push(
        ...formatImportIssues(customerLabel, customerResult.error.issues)
      )
      continue
    }

    const customerId = crypto.randomUUID()
    const customerEvents: ParsedImportEvent[] = []
    const customerTransactions: ParsedImportTransaction[] = []
    let customerHasError = false

    for (const [eventIndex, event] of entry.events.entries()) {
      const eventLabel = `${customerLabel}.events[${eventIndex}]`
      const eventId = crypto.randomUUID()
      const parsed = parseCalendarEvent({
        event,
        eventId,
        customerId,
        title: customerResult.data.name,
        label: eventLabel,
      })

      if (!parsed.event) {
        errors.push(...parsed.errors)
        customerHasError = true
        continue
      }

      customerEvents.push(parsed.event)

      if (!event.transaction) continue

      const payment = parseEventPayment({
        eventId,
        value: event.transaction.value,
        date: event.transaction.date,
        paymentMethod: event.transaction.paymentMethod,
        label: eventLabel,
        canceled: parsed.event.canceledAt !== null,
      })

      if (!payment.payment) {
        errors.push(...payment.errors)
        customerHasError = true
        continue
      }

      customerTransactions.push({
        id: crypto.randomUUID(),
        type: "INCOME",
        paymentMethod: payment.payment.paymentMethod,
        description: `Pagamento - ${customerResult.data.name}`,
        occurredOn: payment.payment.occurredOn,
        amount: payment.payment.amount,
        eventId,
      })
    }

    if (customerHasError) continue

    customers.push({
      id: customerId,
      ...customerResult.data,
    })
    events.push(...customerEvents)
    transactions.push(...customerTransactions)
  }

  for (const [index, event] of fileResult.data.events.entries()) {
    const eventLabel = `events[${index}]`
    const eventId = crypto.randomUUID()
    const parsed = parseCalendarEvent({
      event,
      eventId,
      customerId: null,
      title: event.name,
      label: eventLabel,
    })

    if (!parsed.event) {
      errors.push(...parsed.errors)
      continue
    }

    events.push(parsed.event)

    if (!event.transaction) continue

    const payment = parseEventPayment({
      eventId,
      value: event.transaction.value,
      date: event.transaction.date,
      paymentMethod: event.transaction.paymentMethod,
      label: eventLabel,
      canceled: parsed.event.canceledAt !== null,
    })

    if (!payment.payment) {
      errors.push(...payment.errors)
      continue
    }

    transactions.push({
      id: crypto.randomUUID(),
      type: "INCOME",
      paymentMethod: payment.payment.paymentMethod,
      description: `Pagamento - ${parsed.event.title}`,
      occurredOn: payment.payment.occurredOn,
      amount: payment.payment.amount,
      eventId,
    })
  }

  for (const [index, transaction] of fileResult.data.transactions.entries()) {
    const label = `transactions[${index}]`
    const result = createTransactionSchema.safeParse({
      type: transaction.nature,
      description: transaction.description,
      occurredOn: transaction.date,
      amount: amountFromNumber(transaction.value),
      categoryId: null,
      paymentMethod: transaction.paymentMethod,
    })

    if (!result.success) {
      errors.push(...formatImportIssues(label, result.error.issues))
      continue
    }

    transactions.push({
      id: crypto.randomUUID(),
      type: result.data.type,
      paymentMethod: result.data.paymentMethod,
      description: result.data.description,
      occurredOn: result.data.occurredOn,
      amount: result.data.amount,
      eventId: null,
    })
  }

  if (errors.length > 0) {
    return { data: null, errors }
  }

  if (
    customers.length === 0 &&
    events.length === 0 &&
    transactions.length === 0
  ) {
    return {
      data: null,
      errors: ["O arquivo não contém clientes, eventos ou transações."],
    }
  }

  return {
    data: { customers, events, transactions },
    errors: [],
  }
}
