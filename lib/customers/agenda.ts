import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

const monthKeyPattern = /^(\d{4})-(0[1-9]|1[0-2])$/

export function getClientTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
}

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

export function nextMonthStart(month: string) {
  const match = monthKeyPattern.exec(month)

  if (!match) {
    throw new Error("Mês inválido")
  }

  const year = Number(match[1])
  const monthNumber = Number(match[2])
  const next = new Date(Date.UTC(year, monthNumber, 1))

  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-01`
}
