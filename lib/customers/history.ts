import { format, isSameDay, startOfDay, subDays } from "date-fns"
import { ptBR } from "date-fns/locale"

import { parseDateValue } from "@/lib/formatters"
import type { CustomerHistoryEntry } from "@/server/customers/customer-history-schema"

export type HistoryDayGroup = {
  occurredOn: string
  entries: CustomerHistoryEntry[]
}

export function formatHistoryDayLabel(occurredOn: string) {
  const date = parseDateValue(occurredOn)
  if (!date) return occurredOn

  const today = startOfDay(new Date())
  if (isSameDay(date, today)) return "Hoje"
  if (isSameDay(date, subDays(today, 1))) return "Ontem"

  return format(date, "d 'de' MMMM 'de' yyyy", { locale: ptBR })
}

export function groupHistoryByDay(
  entries: CustomerHistoryEntry[]
): HistoryDayGroup[] {
  const groups: HistoryDayGroup[] = []

  for (const entry of entries) {
    const last = groups[groups.length - 1]
    if (last && last.occurredOn === entry.occurredOn) {
      last.entries.push(entry)
    } else {
      groups.push({ occurredOn: entry.occurredOn, entries: [entry] })
    }
  }

  return groups
}

export type HistoryDateBounds = {
  today: Date
  startMonth: Date
  endMonth: Date
}

export function getHistoryDateBounds(now = new Date()): HistoryDateBounds {
  const today = startOfDay(now)

  return {
    today,
    startMonth: new Date(today.getFullYear() - 30, 0),
    endMonth: today,
  }
}
