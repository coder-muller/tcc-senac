import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import type { CalendarEvent } from "@/lib/calendar"

const monthKeyPattern = /^(\d{4})-(0[1-9]|1[0-2])$/

export function formatMonthKey(month: string) {
  const match = monthKeyPattern.exec(month)

  if (!match) {
    return month
  }

  const year = Number(match[1])
  const monthIndex = Number(match[2]) - 1
  const label = format(new Date(year, monthIndex, 1), "MMMM yyyy", {
    locale: ptBR,
  })

  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function groupEventsByMonth(events: CalendarEvent[]) {
  const groups: { month: string; events: CalendarEvent[] }[] = []

  for (const event of events) {
    const month = format(event.start, "yyyy-MM")
    const last = groups[groups.length - 1]

    if (last?.month === month) {
      last.events.push(event)
    } else {
      groups.push({ month, events: [event] })
    }
  }

  return groups
}
