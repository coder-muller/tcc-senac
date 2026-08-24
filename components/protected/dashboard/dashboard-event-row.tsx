"use client"

import { format } from "date-fns"

import {
  formatWaitingWait,
  isEventWaiting,
  type CalendarEvent,
} from "@/lib/calendar"
import { cn } from "@/lib/utils"
import { CalendarEventChrome } from "@/components/protected/calendar/calendar-event-chrome"

type DashboardEventRowProps = {
  event: CalendarEvent
  now: Date
  dimmed?: boolean
  live?: boolean
  canUpdate: boolean
  canDelete: boolean
  waitingEnabled: boolean
  isDeleting?: boolean
  isCanceling?: boolean
  isTogglingWaiting?: boolean
  isRemovingPayment?: boolean
  onEdit: (event: CalendarEvent) => void
  onDelete: (event: CalendarEvent) => Promise<void>
  onCancel: (event: CalendarEvent) => Promise<void>
  onToggleWaiting: (event: CalendarEvent, waiting: boolean) => Promise<void>
  onAddPayment: (event: CalendarEvent) => void
  onRemovePayment: (event: CalendarEvent) => Promise<void>
}

export function DashboardEventRow({
  event,
  now,
  dimmed = false,
  live = false,
  waitingEnabled,
  ...chromeProps
}: DashboardEventRowProps) {
  const waiting = waitingEnabled && isEventWaiting(event)
  const timeLabel = event.allDay ? "Dia" : format(event.start, "HH:mm")

  return (
    <CalendarEventChrome
      event={event}
      waitingEnabled={waitingEnabled}
      popoverSide="bottom"
      triggerClassName={cn(
        "flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left outline-none",
        "transition-[transform,background-color] duration-150 ease-out",
        "hover:bg-muted/60",
        "focus-visible:ring-2 focus-visible:ring-ring/50",
        "active:scale-[0.96]",
        dimmed && "opacity-50",
        live && "bg-muted/40"
      )}
      {...chromeProps}
    >
      <span className="w-11 shrink-0 text-xs text-muted-foreground tabular-nums">
        {timeLabel}
      </span>
      <span
        data-event-tone={event.tone}
        className="w-0.5 self-stretch rounded-full bg-(--event-accent)"
        aria-hidden
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          {event.title}
        </span>
        {event.customer ? (
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            {event.customer}
          </span>
        ) : null}
      </span>
      {waiting ? (
        <span className="shrink-0 rounded-md bg-calendar-waiting/10 px-2 py-0.5 text-[11px] font-medium text-calendar-waiting">
          {event.waitingAt
            ? formatWaitingWait(event.waitingAt, now)
            : "Em espera"}
        </span>
      ) : live ? (
        <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
          Acontecendo
        </span>
      ) : null}
    </CalendarEventChrome>
  )
}
