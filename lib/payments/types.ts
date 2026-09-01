import type { PaymentMethod } from "@/lib/db/schema"

/**
 * Where a payment comes from. Installments live in `event_installments`;
 * one-off payments are `transactions` tied to an event with no installment.
 */
export type CustomerPaymentSource = "installment" | "direct"

export type CustomerPaymentStatus = "overdue" | "upcoming" | "paid"

export const customerPaymentStatuses = [
  "overdue",
  "upcoming",
  "paid",
] as const satisfies readonly CustomerPaymentStatus[]

export const customerPaymentStatusLabels: Record<
  CustomerPaymentStatus,
  string
> = {
  overdue: "Vencidas",
  upcoming: "A vencer",
  paid: "Pagas",
}

/** One payment row on the customer payments tab, from either source. */
export type CustomerPayment = {
  /** Installment id when `source` is "installment", transaction id otherwise. */
  id: string
  source: CustomerPaymentSource
  status: CustomerPaymentStatus
  customerId: string
  eventId: string
  eventTitle: string
  eventStart: Date
  eventCanceledAt: Date | null
  /** Position in the plan. Always 1/1 for one-off payments. */
  number: number
  totalCount: number
  /** Date-only value. Null for one-off payments, which are paid on creation. */
  dueDate: string | null
  /** Canonical amount owed, e.g. "100.00". */
  amount: string
  /** Set once the payment landed in `transactions`. */
  transactionId: string | null
  paidOn: string | null
  paidAmount: string | null
  paymentMethod: PaymentMethod | null
  /** `paidOn` when paid, `dueDate` otherwise. Drives ordering and paging. */
  sortDate: string
}

/** Keyset cursor: the last row's sort date plus its id, to break ties. */
export type CustomerPaymentCursor = {
  sortDate: string
  id: string
}

export type CustomerPaymentGroup = "due" | "event"

export const customerPaymentGroups = [
  "due",
  "event",
] as const satisfies readonly CustomerPaymentGroup[]

export const customerPaymentGroupLabels: Record<CustomerPaymentGroup, string> =
  {
    due: "Por vencimento",
    event: "Por evento",
  }

export const customerPaymentGroupShortLabels: Record<
  CustomerPaymentGroup,
  string
> = {
  due: "Vencimento",
  event: "Evento",
}

/** Aggregate for a status section header, ignoring pagination. */
export type CustomerPaymentTotal = {
  count: number
  /** Canonical amount, e.g. "1250.00". */
  amount: string
}

export type CustomerPaymentTotals = Record<
  CustomerPaymentStatus,
  CustomerPaymentTotal
>

/** One event card in the "by event" grouping, with all of its payments. */
export type CustomerPaymentEventGroup = {
  eventId: string
  eventTitle: string
  eventStart: Date
  eventCanceledAt: Date | null
  payments: CustomerPayment[]
}

export type CustomerPaymentEventCursor = {
  /** ISO timestamp of the event start. */
  start: string
  eventId: string
}
