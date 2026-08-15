"use client"

import Link from "next/link"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import {
  formatTimeRange,
  isEventWaiting,
  toISODate,
  type CalendarEvent,
} from "@/lib/calendar"

type CustomerAgendaEventProps = {
  event: CalendarEvent
}

export function CustomerAgendaEvent({ event }: CustomerAgendaEventProps) {
  const dayLabel = format(event.start, "d")
  const monthLabel = format(event.start, "MMM", { locale: ptBR }).replace(
    ".",
    ""
  )
  const waiting = isEventWaiting(event)
  const label = event.description?.trim() || event.title

  return (
    <Link
      href={`/calendar?date=${toISODate(event.start)}`}
      className="-mx-2 flex min-h-11 items-center gap-3 rounded-md px-2 py-1.5 transition-colors duration-150 ease-out-strong outline-none hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
    >
      <time
        dateTime={event.start.toISOString()}
        className="flex w-9 shrink-0 flex-col items-center leading-none select-none"
      >
        <span className="text-sm font-semibold tabular-nums">{dayLabel}</span>
        <span className="mt-0.5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
          {monthLabel}
        </span>
      </time>
      <span
        data-event-tone={event.tone}
        className="size-1.5 shrink-0 rounded-full bg-(--event-accent)"
        aria-hidden
      />
      <span className="min-w-0 flex-1 truncate text-sm" title={label}>
        {label}
      </span>
      {waiting ? (
        <span className="shrink-0 rounded-full bg-calendar-waiting/10 px-2 py-0.5 text-[11px] font-medium text-calendar-waiting">
          Em espera
        </span>
      ) : null}
      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
        {formatTimeRange(event.start, event.end, event.allDay)}
      </span>
    </Link>
  )
}
