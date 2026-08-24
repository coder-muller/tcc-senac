"use client"

import { isSameDay } from "date-fns"

import { weekdayShort } from "@/lib/calendar"
import type { WeekDaySummary } from "@/lib/dashboard/agenda"
import { cn } from "@/lib/utils"

type DashboardWeekStripProps = {
  days: WeekDaySummary[]
  focusedDate: Date
  today: Date
  onSelectDay: (date: Date) => void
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
      className="-mx-4 flex snap-x snap-mandatory [scrollbar-width:thin] gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:snap-none md:overflow-visible md:px-0"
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
              "flex min-w-[4.75rem] shrink-0 snap-start flex-col items-stretch gap-1 rounded-xl px-3 py-2.5 text-left outline-none md:min-w-0 md:flex-1",
              "transition-[transform,background-color,box-shadow] duration-150 ease-out",
              "hover:bg-muted/70",
              "focus-visible:ring-2 focus-visible:ring-ring/50",
              "active:scale-[0.96]",
              isFocused
                ? "bg-muted shadow-[inset_0_0_0_1px] shadow-foreground/10"
                : "bg-muted/30"
            )}
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] font-medium text-muted-foreground">
                {weekdayShort(day.date)}
              </span>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {day.count}
              </span>
            </span>
            <span
              className={cn(
                "font-heading text-2xl leading-none font-semibold tracking-tight tabular-nums",
                !isToday && "text-foreground/80"
              )}
            >
              {day.date.getDate()}
            </span>
            <span className="mt-0.5 min-h-4 w-full truncate text-xs text-muted-foreground">
              {day.peekTitle ?? "Livre"}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export function DashboardWeekStripSkeleton() {
  return (
    <div className="-mx-4 flex gap-2 overflow-hidden px-4 md:mx-0 md:px-0">
      {Array.from({ length: 7 }, (_, index) => (
        <div
          key={index}
          className="h-[5.75rem] min-w-[4.75rem] flex-1 rounded-xl bg-muted/50 md:min-w-0"
        />
      ))}
    </div>
  )
}
