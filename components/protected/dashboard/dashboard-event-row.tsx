"use client"

import { format } from "date-fns"

import {
  formatWaitingWait,
  isEventWaiting,
  type CalendarEvent,
} from "@/lib/calendar"
import { cn } from "@/lib/utils"
import { CalendarEventChrome } from "@/components/protected/calendar/calendar-event-chrome"
import {
  unconfirmedFenceClassName,
  useEventUnconfirmed,
} from "@/components/protected/calendar/use-event-unconfirmed"

type DashboardEventRowProps = {
  event: CalendarEvent
  now: Date
  dimmed?: boolean
  live?: boolean
  canUpdate: boolean
  canDelete: boolean
  waitingEnabled: boolean
  confirmationsEnabled: boolean
  isDeleting?: boolean
  isCanceling?: boolean
  isTogglingWaiting?: boolean
  isTogglingConfirmed?: boolean
  isRemovingPayment?: boolean
  isRemovingInstallments?: boolean
  isDeletingSeries?: boolean
  onEdit: (event: CalendarEvent) => void
  onDelete: (event: CalendarEvent) => Promise<void>
  onCancel: (event: CalendarEvent) => Promise<void>
  onToggleWaiting: (event: CalendarEvent, waiting: boolean) => Promise<void>
  onToggleConfirmed: (event: CalendarEvent, confirmed: boolean) => Promise<void>
  onAddPayment: (event: CalendarEvent) => void
  onRemovePayment: (event: CalendarEvent) => Promise<void>
  onRemoveInstallments: (event: CalendarEvent) => Promise<void>
  onDeleteSeries: (event: CalendarEvent) => Promise<void>
}

export function DashboardEventRow({
  event,
  now,
  dimmed = false,
  live = false,
  waitingEnabled,
  confirmationsEnabled,
  ...chromeProps
}: DashboardEventRowProps) {
  const waiting = waitingEnabled && isEventWaiting(event)
  const unconfirmed = useEventUnconfirmed(event, confirmationsEnabled)
  const timeLabel = event.allDay ? "Dia" : format(event.start, "HH:mm")

  return (
    <CalendarEventChrome
      event={event}
      waitingEnabled={waitingEnabled}
      confirmationsEnabled={confirmationsEnabled}
      triggerClassName={cn(
        "flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left outline-none",
        "transition-[transform,background-color,box-shadow] duration-150 ease-out",
        "hover:bg-muted/60",
        "focus-visible:ring-2 focus-visible:ring-ring/50",
        "active:scale-[0.99]",
        dimmed && "opacity-50",
        live && "bg-muted/40",
        waiting &&
          "bg-[color-mix(in_oklch,var(--calendar-waiting)_12%,var(--background))] shadow-[inset_0_0_0_1px] shadow-calendar-waiting/30 hover:bg-[color-mix(in_oklch,var(--calendar-waiting)_18%,var(--background))]",
        unconfirmed && !waiting && unconfirmedFenceClassName
      )}
      {...chromeProps}
    >
      <span
        className={cn(
          "w-11 shrink-0 text-xs tabular-nums",
          waiting
            ? "font-medium text-calendar-waiting"
            : "text-muted-foreground"
        )}
      >
        {timeLabel}
      </span>
      <span
        data-event-tone={event.tone}
        className={cn(
          "w-0.5 self-stretch rounded-full",
          waiting ? "bg-calendar-waiting" : "bg-(--event-accent)"
        )}
        aria-hidden
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          {event.title}
        </span>
        {event.customer && event.customer !== event.title ? (
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            {event.customer}
          </span>
        ) : null}
      </span>
      {waiting ? (
        <span className="shrink-0 rounded-md bg-calendar-waiting/15 px-2 py-0.5 text-[11px] font-medium text-calendar-waiting">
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
