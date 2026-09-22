"use client"

import { isSameMonth, isToday } from "date-fns"

import {
  getMonthGrid,
  MAX_MONTH_VISIBLE_EVENTS,
  toISODate,
  weekdayShort,
  type CalendarEvent,
} from "@/lib/calendar"
import { CalendarEventBlock } from "@/components/protected/calendar/calendar-event-block"
import { cn } from "@/lib/utils"

type CalendarMonthViewProps = {
  date: Date
  events: CalendarEvent[]
  canUpdate: boolean
  canDelete: boolean
  waitingEnabled: boolean
  confirmationsEnabled: boolean
  deletingEventId: string | null
  cancelingEventId: string | null
  waitingEventId: string | null
  confirmingEventId: string | null
  removingPaymentEventId: string | null
  removingInstallmentsEventId: string | null
  deletingSeriesId: string | null
  onDayClick: (day: Date) => void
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

function eventsForDay(events: CalendarEvent[], day: Date) {
  const dayKey = toISODate(day)

  return events.filter((event) => {
    if (event.allDay) {
      return toISODate(event.start) <= dayKey && toISODate(event.end) > dayKey
    }

    return toISODate(event.start) === dayKey
  })
}

export function CalendarMonthView({
  date,
  events,
  canUpdate,
  canDelete,
  waitingEnabled,
  confirmationsEnabled,
  deletingEventId,
  cancelingEventId,
  waitingEventId,
  confirmingEventId,
  removingPaymentEventId,
  removingInstallmentsEventId,
  deletingSeriesId,
  onDayClick,
  onEdit,
  onDelete,
  onCancel,
  onToggleWaiting,
  onToggleConfirmed,
  onAddPayment,
  onRemovePayment,
  onRemoveInstallments,
  onDeleteSeries,
}: CalendarMonthViewProps) {
  const days = getMonthGrid(date)
  const weekdays = days.slice(0, 7)

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-auto pb-20 md:pb-0">
      <div className="grid min-h-[36rem] flex-1 grid-cols-7 grid-rows-[auto_repeat(6,minmax(5.5rem,1fr))]">
        {weekdays.map((day) => (
          <div
            key={`label-${weekdayShort(day)}`}
            className="border-b px-2 py-2 text-[10px] font-medium tracking-[0.14em] text-muted-foreground"
          >
            {weekdayShort(day)}
          </div>
        ))}
        {days.map((day) => {
          const inMonth = isSameMonth(day, date)
          const today = isToday(day)
          const dayEvents = eventsForDay(events, day)
          const visible = dayEvents.slice(0, MAX_MONTH_VISIBLE_EVENTS)
          const hidden = dayEvents.length - visible.length

          return (
            <div
              key={toISODate(day)}
              className={cn(
                "flex min-h-0 flex-col gap-0.5 border-t border-l p-1",
                !inMonth && "bg-muted/20"
              )}
            >
              <div className="flex justify-end">
                <button
                  type="button"
                  aria-current={today ? "date" : undefined}
                  aria-label={`Abrir ${day.getDate()} em vista dia`}
                  onClick={() => onDayClick(day)}
                  className={cn(
                    "flex size-7 items-center justify-center text-xs tabular-nums outline-none",
                    "transition-colors duration-150 ease-out",
                    "hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50",
                    today
                      ? "rounded-full bg-foreground font-medium text-background hover:bg-foreground/90"
                      : cn(
                          "rounded-full",
                          inMonth
                            ? "text-foreground"
                            : "text-muted-foreground/70"
                        )
                  )}
                >
                  {day.getDate()}
                </button>
              </div>
              <div className="flex min-h-0 flex-1 flex-col gap-0.5">
                {visible.map((event) => (
                  <CalendarEventBlock
                    key={event.id}
                    event={event}
                    variant="month"
                    canUpdate={canUpdate}
                    canDelete={canDelete}
                    waitingEnabled={waitingEnabled}
                    confirmationsEnabled={confirmationsEnabled}
                    isDeleting={deletingEventId === event.id}
                    isCanceling={cancelingEventId === event.id}
                    isTogglingWaiting={waitingEventId === event.id}
                    isTogglingConfirmed={confirmingEventId === event.id}
                    isRemovingPayment={removingPaymentEventId === event.id}
                    isRemovingInstallments={
                      removingInstallmentsEventId === event.id
                    }
                    isDeletingSeries={deletingSeriesId === event.id}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onCancel={onCancel}
                    onToggleWaiting={onToggleWaiting}
                    onToggleConfirmed={onToggleConfirmed}
                    onAddPayment={onAddPayment}
                    onRemovePayment={onRemovePayment}
                    onRemoveInstallments={onRemoveInstallments}
                    onDeleteSeries={onDeleteSeries}
                  />
                ))}
                {hidden > 0 ? (
                  <button
                    type="button"
                    onClick={() => onDayClick(day)}
                    className="truncate px-1.5 text-left text-[11px] text-muted-foreground transition-colors duration-150 ease-out outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    +{hidden} mais
                  </button>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
