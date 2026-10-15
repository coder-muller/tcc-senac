"use client"

import Link from "next/link"
import { format, startOfDay } from "date-fns"

import { isEventCanceled, toISODate, type CalendarEvent } from "@/lib/calendar"
import { formatEventCount } from "@/lib/customers/agenda"
import { eventsOverlappingDay } from "@/lib/dashboard/agenda"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"

type DashboardTomorrowPeekProps = {
  events: CalendarEvent[]
  tomorrow: Date
}

function describeTomorrow(events: CalendarEvent[], tomorrow: Date) {
  if (events.length === 0) return "Nada marcado"

  // An overnight event from today runs into tomorrow but doesn't start
  // there, so it counts without being named as the first.
  const first = events.find(
    (event) => !event.allDay && event.start >= startOfDay(tomorrow)
  )
  const count = formatEventCount(events.length)

  if (!first) return count

  const who = first.customer ? ` com ${first.customer}` : ""

  return `${count}, o primeiro às ${format(first.start, "HH:mm")}${who}`
}

/** One quiet line at the foot of today, so tomorrow is never a surprise. */
export function DashboardTomorrowPeek({
  events,
  tomorrow,
}: DashboardTomorrowPeekProps) {
  const tomorrowEvents = eventsOverlappingDay(events, tomorrow).filter(
    (event) => !isEventCanceled(event)
  )

  return (
    <Link
      href={`/calendar?view=day&date=${toISODate(tomorrow)}`}
      className="group flex min-h-11 items-center gap-3 rounded-lg px-2 py-1.5 transition-[background-color] duration-150 ease-out outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      <span className="w-11 shrink-0 text-xs text-muted-foreground">
        Amanhã
      </span>
      <span className="min-w-0 flex-1 truncate text-sm">
        {describeTomorrow(tomorrowEvents, tomorrow)}
      </span>
      <HugeiconsIcon
        icon={ArrowRight01Icon}
        strokeWidth={2}
        aria-hidden
        className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none"
      />
    </Link>
  )
}
