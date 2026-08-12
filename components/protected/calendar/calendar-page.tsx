"use client"

import { useEffect, useMemo } from "react"

import {
  addView,
  getFakeEvents,
  getWeekDays,
  startOfLocalDay,
} from "@/lib/calendar"
import { CalendarMonthView } from "@/components/protected/calendar/calendar-month-view"
import { CalendarTimeGrid } from "@/components/protected/calendar/calendar-time-grid"
import { CalendarToolbar } from "@/components/protected/calendar/calendar-toolbar"
import { useCalendarNow } from "@/components/protected/calendar/use-calendar-now"
import { useCalendarParams } from "@/components/protected/calendar/use-calendar-params"

export function CalendarPage() {
  const { view, date, setParams } = useCalendarParams()
  const now = useCalendarNow()
  const events = useMemo(() => getFakeEvents(), [])
  const gridDates = useMemo(
    () => (view === "day" ? [date] : getWeekDays(date)),
    [date, view]
  )

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return
      }

      const target = event.target as HTMLElement | null

      if (target?.closest("input, textarea, select, [contenteditable=true]")) {
        return
      }

      if (event.key === "t" || event.key === "T") {
        setParams({ date: startOfLocalDay(new Date()) })
      }
    }

    window.addEventListener("keydown", onKeyDown)

    return () => window.removeEventListener("keydown", onKeyDown)
  }, [setParams])

  return (
    <section
      aria-labelledby="calendar-title"
      className="flex min-h-0 flex-1 flex-col"
    >
      <CalendarToolbar
        date={date}
        view={view}
        onToday={() => setParams({ date: startOfLocalDay(new Date()) })}
        onPrevious={() => setParams({ date: addView(date, view, -1) })}
        onNext={() => setParams({ date: addView(date, view, 1) })}
        onViewChange={(nextView) => setParams({ view: nextView })}
      />
      {view === "month" ? (
        <CalendarMonthView
          date={date}
          events={events}
          onDayClick={(day) => setParams({ view: "day", date: day })}
        />
      ) : (
        <CalendarTimeGrid
          dates={gridDates}
          events={events}
          now={now}
          onDayClick={(day) => setParams({ view: "day", date: day })}
        />
      )}
    </section>
  )
}
