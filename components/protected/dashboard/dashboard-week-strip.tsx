"use client"

import { isSameDay } from "date-fns"

import { weekdayShort } from "@/lib/calendar"
import type { WeekDaySummary } from "@/lib/dashboard/agenda"
import { cn } from "@/lib/utils"

/** Past this many events the dots stop reading as a count and become texture. */
const MAX_DOTS = 5

type DashboardWeekStripProps = {
  days: WeekDaySummary[]
  focusedDate: Date
  today: Date
  onSelectDay: (date: Date) => void
}

function EventDots({ count, active }: { count: number; active: boolean }) {
  if (count === 0) {
    return <span className="h-1.5" aria-hidden />
  }

  return (
    <span className="flex h-1.5 items-center gap-1" aria-hidden>
      {Array.from({ length: Math.min(count, MAX_DOTS) }, (_, index) => (
        <span
          key={index}
          className={cn(
            "size-1.5 rounded-full transition-colors duration-150 ease-out",
            active ? "bg-foreground/70" : "bg-foreground/30"
          )}
        />
      ))}
      {count > MAX_DOTS ? (
        <span className="font-mono text-[9px] leading-none text-muted-foreground tabular-nums">
          +{count - MAX_DOTS}
        </span>
      ) : null}
    </span>
  )
}

export function DashboardWeekStrip({
  days,
  focusedDate,
  today,
  onSelectDay,
}: DashboardWeekStripProps) {
  return (
    <div
      aria-label="Dias da semana"
      className="flex snap-x snap-mandatory [scrollbar-width:thin] gap-2 overflow-x-auto pb-1 md:snap-none md:overflow-visible"
    >
      {days.map((day) => {
        const isToday = isSameDay(day.date, today)
        const isFocused = isSameDay(day.date, focusedDate)

        return (
          <button
            key={day.date.toISOString()}
            type="button"
            aria-pressed={isFocused}
            aria-current={isToday ? "date" : undefined}
            aria-label={`${weekdayShort(day.date)} ${day.date.getDate()}, ${day.count === 1 ? "1 evento" : `${day.count} eventos`}`}
            onClick={() => onSelectDay(day.date)}
            className={cn(
              "flex min-w-[4.25rem] shrink-0 snap-start flex-col items-start gap-1.5 rounded-xl px-3 py-2.5 text-left outline-none md:min-w-0 md:flex-1",
              "transition-[transform,background-color,box-shadow] duration-150 ease-out",
              "hover:bg-muted/70",
              "focus-visible:ring-2 focus-visible:ring-ring/50",
              "active:scale-[0.96]",
              isFocused
                ? "bg-muted shadow-[inset_0_0_0_1px] shadow-foreground/10"
                : "bg-muted/30"
            )}
          >
            <span className="flex items-center gap-1.5">
              <span
                className={cn(
                  "text-[10px] font-medium tracking-[0.12em] uppercase",
                  isFocused ? "text-foreground/70" : "text-muted-foreground"
                )}
              >
                {weekdayShort(day.date)}
              </span>
              {isToday ? (
                <span
                  aria-hidden
                  className="size-1.5 rounded-full bg-calendar-now"
                />
              ) : null}
            </span>
            <span
              className={cn(
                "font-heading text-2xl leading-none font-semibold tracking-tight tabular-nums",
                isToday || isFocused ? "text-foreground" : "text-foreground/70"
              )}
            >
              {day.date.getDate()}
            </span>
            <EventDots count={day.count} active={isFocused} />
          </button>
        )
      })}
    </div>
  )
}

export function DashboardWeekStripSkeleton() {
  return (
    <div className="flex gap-2 overflow-hidden">
      {Array.from({ length: 7 }, (_, index) => (
        <div
          key={index}
          className="h-[5.25rem] min-w-[4.25rem] flex-1 rounded-xl bg-muted/50 md:min-w-0"
        />
      ))}
    </div>
  )
}
