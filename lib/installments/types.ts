import type { PaymentMethod } from "@/lib/db/schema"

/** One installment as shown on the customer detail tab. */
export type CustomerInstallment = {
  id: string
  /** Null when the plan hangs off the customer alone, with no event. */
  eventId: string | null
  /** The event title, or the plan description when there is no event. */
  eventTitle: string
  eventCanceledAt: Date | null
  customerId: string
  number: number
  totalCount: number
  /** Date-only value, e.g. "2026-09-15". */
  dueDate: string
  /** Canonical amount, e.g. "100.00". */
  amount: string
  /** Set when the installment has been paid. */
  transactionId: string | null
  paidOn: string | null
  paidAmount: string | null
  paymentMethod: PaymentMethod | null
}

export type InstallmentStatus = "overdue" | "upcoming" | "paid"

export const installmentSections = ["overdue", "upcoming", "paid"] as const

export const installmentSectionLabels: Record<InstallmentStatus, string> = {
  overdue: "Vencidas",
  upcoming: "A vencer",
  paid: "Pagas",
}
