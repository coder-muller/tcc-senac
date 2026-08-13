"use client"

import Link from "next/link"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import { formatTimeRange, toISODate, type CalendarEvent } from "@/lib/calendar"

type CustomerAgendaEventProps = {
  event: CalendarEvent
}

export function CustomerAgendaEvent({ event }: CustomerAgendaEventProps) {
  const dateLabel = format(event.start, "d MMM", { locale: ptBR })

  return (
    <Link
      href={`/calendar?date=${toISODate(event.start)}`}
      className="flex min-h-10 items-center gap-3 rounded-md px-1 py-1 transition-colors duration-150 ease-out outline-none hover:bg-muted/70 focus-visible:bg-muted/70"
    >
      <span
        data-event-tone={event.tone}
        className="size-2 shrink-0 rounded-full bg-(--event-accent)"
        aria-hidden
      />
      <span className="w-14 shrink-0 text-xs text-muted-foreground tabular-nums">
        {dateLabel}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm">{event.title}</span>
      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
        {formatTimeRange(event.start, event.end, event.allDay)}
      </span>
    </Link>
  )
}
