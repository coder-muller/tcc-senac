import { eventTones, type CalendarEvent, type EventTone } from "@/lib/calendar"

type EventRow = {
  id: string
  title: string
  start: Date
  end: Date
  allDay: boolean
  tone: string
  description: string | null
  customerId: string | null
  customerName: string | null
  waitingAt: Date | null
  canceledAt: Date | null
  paymentId?: string | null
}

function toEventTone(value: string): EventTone {
  if ((eventTones as readonly string[]).includes(value)) {
    return value as EventTone
  }

  return "session"
}

export function mapCalendarEvent(row: EventRow): CalendarEvent {
  const customerName = row.customerName ?? undefined

  return {
    id: row.id,
    title: customerName ?? row.title,
    start: row.start,
    end: row.end,
    allDay: row.allDay,
    tone: toEventTone(row.tone),
    description: row.description ?? undefined,
    customerId: row.customerId ?? undefined,
    customer: customerName,
    waitingAt: row.waitingAt ?? undefined,
    canceledAt: row.canceledAt ?? undefined,
    paymentId: row.paymentId ?? undefined,
  }
}
