export const calendarViews = ["day", "week", "month"] as const

export type CalendarView = (typeof calendarViews)[number]

export const eventTones = [
  "session",
  "meeting",
  "internal",
  "hold",
  "sage",
  "rose",
] as const

export type EventTone = (typeof eventTones)[number]

export const eventConfirmationSources = ["customer", "organization"] as const

export type EventConfirmationSource = (typeof eventConfirmationSources)[number]

export type CalendarEvent = {
  id: string
  title: string
  start: Date
  end: Date
  allDay: boolean
  tone: EventTone
  description?: string
  customerId?: string
  customer?: string
  waitingAt?: Date
  canceledAt?: Date
  confirmationToken: string
  confirmedAt?: Date
  confirmedBy?: EventConfirmationSource
  paymentId?: string
  installments?: EventInstallmentSummary
  /** Set when the event is one session of a package. */
  series?: EventSeriesSummary
}

export type EventSeriesSummary = {
  id: string
  /** Position of this session inside the package, e.g. 3 of 8. */
  number: number
  total: number
}

/** Aggregated installment plan state, present only on events that have one. */
export type EventInstallmentSummary = {
  total: number
  paid: number
  /** Canonical amounts, e.g. "1200.00". */
  totalAmount: string
  paidAmount: string
}

export type EventPaymentState = "unpaid" | "partial" | "paid"

/** Whether any money has come in for the event, in full or as an installment. */
export function hasEventPayment(event: CalendarEvent): boolean {
  return Boolean(event.paymentId) || (event.installments?.paid ?? 0) > 0
}

export function getEventPaymentState(event: CalendarEvent): EventPaymentState {
  if (event.installments) {
    if (event.installments.total === 0) return "unpaid"
    if (event.installments.paid === 0) return "partial"

    return event.installments.paid === event.installments.total
      ? "paid"
      : "partial"
  }

  return event.paymentId ? "paid" : "unpaid"
}

export const TONE_COLOR_LABELS: Record<EventTone, string> = {
  session: "Azul",
  meeting: "Âmbar",
  internal: "Roxo",
  hold: "Cinza",
  sage: "Verde",
  rose: "Rosa",
}
