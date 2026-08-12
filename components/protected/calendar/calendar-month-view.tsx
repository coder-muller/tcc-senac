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
  onDayClick: (day: Date) => void
  onCreateDay: (day: Date) => void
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
  onDayClick,
  onCreateDay,
}: CalendarMonthViewProps) {
  const days = getMonthGrid(date)
  const weekdays = days.slice(0, 7)

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-auto">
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
                "flex min-h-0 cursor-pointer flex-col gap-0.5 border-t border-l p-1",
                "transition-colors duration-150 ease-out hover:bg-muted/30",
                !inMonth && "bg-muted/20"
              )}
              onClick={() => onCreateDay(day)}
            >
              <div className="flex justify-end">
                <button
                  type="button"
                  aria-current={today ? "date" : undefined}
                  aria-label={`Abrir ${day.getDate()} em vista dia`}
                  onClick={(event) => {
                    event.stopPropagation()
                    onDayClick(day)
                  }}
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
                  <div
                    key={event.id}
                    onClick={(clickEvent) => clickEvent.stopPropagation()}
                  >
                    <CalendarEventBlock event={event} variant="month" />
                  </div>
                ))}
                {hidden > 0 ? (
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      onDayClick(day)
                    }}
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
