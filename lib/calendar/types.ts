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
  paymentId?: string
}

export const TONE_COLOR_LABELS: Record<EventTone, string> = {
  session: "Azul",
  meeting: "Âmbar",
  internal: "Roxo",
  hold: "Cinza",
  sage: "Verde",
  rose: "Rosa",
}
