import type { PaymentMethod } from "@/lib/db/schema"

/**
 * Where a payment comes from. Installments live in `event_installments`;
 * one-off payments are `transactions` with no installment. Either kind may
 * hang off an event or off the customer alone.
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
  /** What the row is named after: the event title, or the description. */
  title: string
  /** Null when the payment hangs off the customer alone. */
  eventId: string | null
  eventStart: Date | null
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
  /** Set when the row is one session of a package. */
  seriesId: string | null
  /** When the package starts; names it, e.g. "Pacote set/2026". */
  seriesStart: Date | null
}

export const customerPaymentFilters = [
  "all",
  ...customerPaymentStatuses,
] as const
export type CustomerPaymentFilter = (typeof customerPaymentFilters)[number]

export const customerPaymentFilterLabels: Record<
  CustomerPaymentFilter,
  string
> = {
  all: "Todos",
  overdue: "Vencidos",
  upcoming: "A vencer",
  paid: "Pagos",
}

/** "status" puts what is open first, by due date, then the paid ones from
 * the most recent backwards. The other two are plain chronological orders. */
export const customerPaymentSorts = ["status", "recent", "oldest"] as const
export type CustomerPaymentSort = (typeof customerPaymentSorts)[number]

export const customerPaymentSortLabels: Record<CustomerPaymentSort, string> = {
  status: "Em aberto primeiro",
  recent: "Mais recentes",
  oldest: "Mais antigos",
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
