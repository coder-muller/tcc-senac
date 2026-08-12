export const calendarViews = ["day", "week", "month"] as const

export type CalendarView = (typeof calendarViews)[number]

export const eventTones = ["session", "meeting", "internal", "hold"] as const

export type EventTone = (typeof eventTones)[number]

export type CalendarEvent = {
  id: string
  title: string
  start: Date
  end: Date
  allDay: boolean
  tone: EventTone
  customer?: string
  location?: string
}

export const TONE_LABELS: Record<EventTone, string> = {
  session: "Atendimento",
  meeting: "Reunião",
  internal: "Interno",
  hold: "Bloqueio",
}
