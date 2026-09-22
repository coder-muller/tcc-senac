import {
  eventConfirmationSources,
  eventTones,
  type CalendarEvent,
  type EventConfirmationSource,
  type EventTone,
} from "@/lib/calendar"
import { canonicalAmountToCents, toBRLAmountString } from "@/lib/formatters"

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
  confirmationToken: string
  confirmedAt: Date | null
  confirmedBy: string | null
  paymentId?: string | null
  installmentTotal?: number | null
  installmentPaid?: number | null
  installmentTotalAmount?: string | number | null
  installmentPaidAmount?: string | number | null
  seriesId?: string | null
  sessionNumber?: number | null
  sessionCount?: number | null
}

function toEventTone(value: string): EventTone {
  if ((eventTones as readonly string[]).includes(value)) {
    return value as EventTone
  }

  return "session"
}

function toConfirmedBy(
  value: string | null
): EventConfirmationSource | undefined {
  if ((eventConfirmationSources as readonly string[]).includes(value ?? "")) {
    return value as EventConfirmationSource
  }

  return undefined
}

function toCanonicalAmount(value: string | number | null | undefined): string {
  if (value == null) return toBRLAmountString(0)

  return toBRLAmountString(canonicalAmountToCents(String(value)))
}

export function mapCalendarEvent(row: EventRow): CalendarEvent {
  const customerName = row.customerName ?? undefined
  const total = row.installmentTotal == null ? 0 : Number(row.installmentTotal)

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
    confirmationToken: row.confirmationToken,
    confirmedAt: row.confirmedAt ?? undefined,
    confirmedBy: toConfirmedBy(row.confirmedBy),
    paymentId: row.paymentId ?? undefined,
    installments:
      !Number.isFinite(total) || total === 0
        ? undefined
        : {
            total,
            paid: Number(row.installmentPaid ?? 0),
            totalAmount: toCanonicalAmount(row.installmentTotalAmount),
            paidAmount: toCanonicalAmount(row.installmentPaidAmount),
          },
    series:
      row.seriesId && row.sessionNumber != null && row.sessionCount != null
        ? {
            id: row.seriesId,
            number: Number(row.sessionNumber),
            total: Number(row.sessionCount),
          }
        : undefined,
  }
}
