import { format, isSameYear, isToday, isYesterday } from "date-fns"
import { ptBR } from "date-fns/locale"

import { parseDateValue } from "@/lib/formatters"

export function formatTransactionDate(value: string) {
  const parsed = parseDateValue(value)
  if (!parsed) return value
  if (isToday(parsed)) return "Hoje"
  if (isYesterday(parsed)) return "Ontem"

  const pattern = isSameYear(parsed, new Date()) ? "d MMM" : "d MMM yyyy"
  return format(parsed, pattern, { locale: ptBR }).replaceAll(".", "")
}
