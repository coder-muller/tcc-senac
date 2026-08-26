import {
  addDays,
  addMonths,
  addQuarters,
  addYears,
  format,
  isSameMonth,
  isSameYear,
  startOfDay,
  startOfMonth,
  startOfQuarter,
  startOfYear,
} from "date-fns"
import { ptBR } from "date-fns/locale"

import { isCalendarMonthRange, type DateOnlyRange } from "@/lib/finances/period"
import {
  canonicalAmountToCents,
  parseDateValue,
  toDateValue,
} from "@/lib/formatters"

export const REPORT_SERIES_GROUPS = ["day", "month", "quarter", "year"] as const

export type ReportSeriesGroup = (typeof REPORT_SERIES_GROUPS)[number]

export const DEFAULT_REPORT_SERIES_GROUP: ReportSeriesGroup = "day"

export const MAX_SERIES_BUCKETS = 62

export type RevenueExpensePoint = {
  date: string
  income: string
  expense: string
}

export const REPORT_GROUP_LABEL: Record<ReportSeriesGroup, string> = {
  day: "Diário",
  month: "Mensal",
  quarter: "Trimestral",
  year: "Anual",
}

export const REPORT_GROUP_SHORT_LABEL: Record<ReportSeriesGroup, string> = {
  day: "Dia",
  month: "Mês",
  quarter: "Tri",
  year: "Ano",
}

export const REPORT_GROUP_DISABLED_HINT: Record<ReportSeriesGroup, string> = {
  day: "Intervalo longo demais para o modo diário",
  month: "Intervalo longo demais para o modo mensal",
  quarter: "Intervalo longo demais para o modo trimestral",
  year: "Intervalo longo demais para o modo anual",
}

function finerReportSeriesGroup(group: ReportSeriesGroup) {
  const index = REPORT_SERIES_GROUPS.indexOf(group)
  if (index <= 0) {
    return null
  }

  return REPORT_SERIES_GROUPS[index - 1] ?? null
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function rangeDates(range: DateOnlyRange) {
  const from = parseDateValue(range.from)
  const to = parseDateValue(range.to)

  if (!from || !to) {
    return null
  }

  return { from, to }
}

function startOfBucket(date: Date, group: ReportSeriesGroup) {
  if (group === "month") {
    return startOfMonth(date)
  }

  if (group === "quarter") {
    return startOfQuarter(date)
  }

  if (group === "year") {
    return startOfYear(date)
  }

  return startOfDay(date)
}

function addBucket(date: Date, group: ReportSeriesGroup) {
  if (group === "month") {
    return addMonths(date, 1)
  }

  if (group === "quarter") {
    return addQuarters(date, 1)
  }

  if (group === "year") {
    return addYears(date, 1)
  }

  return addDays(date, 1)
}

export function parseReportSeriesGroup(
  value: string | null
): ReportSeriesGroup | null {
  if (
    value === "day" ||
    value === "month" ||
    value === "quarter" ||
    value === "year"
  ) {
    return value
  }

  return null
}

export function listSeriesBucketStarts(
  range: DateOnlyRange,
  group: ReportSeriesGroup
) {
  const dates = rangeDates(range)

  if (!dates) {
    return []
  }

  const starts: string[] = []
  let cursor = startOfBucket(dates.from, group)
  const last = startOfBucket(dates.to, group)

  while (cursor.getTime() <= last.getTime()) {
    starts.push(toDateValue(cursor))
    cursor = addBucket(cursor, group)
  }

  return starts
}

export function countSeriesBuckets(
  range: DateOnlyRange,
  group: ReportSeriesGroup
) {
  return listSeriesBucketStarts(range, group).length
}

export function isReportGroupEnabled(
  range: DateOnlyRange,
  group: ReportSeriesGroup
) {
  const count = countSeriesBuckets(range, group)

  if (count < 1 || count > MAX_SERIES_BUCKETS) {
    return false
  }

  const finer = finerReportSeriesGroup(group)

  if (!finer) {
    return true
  }

  return count < countSeriesBuckets(range, finer)
}

export function reportGroupDisabledHint(
  range: DateOnlyRange,
  group: ReportSeriesGroup
) {
  const label = REPORT_GROUP_LABEL[group].toLowerCase()
  const count = countSeriesBuckets(range, group)

  if (count > MAX_SERIES_BUCKETS) {
    return `Intervalo longo demais para o modo ${label}`
  }

  return `Neste intervalo o modo ${label} não muda o gráfico`
}

export function resolveReportSeriesGroup(
  range: DateOnlyRange,
  requested: ReportSeriesGroup | null
): ReportSeriesGroup {
  if (requested && isReportGroupEnabled(range, requested)) {
    return requested
  }

  return (
    REPORT_SERIES_GROUPS.find((group) => isReportGroupEnabled(range, group)) ??
    "year"
  )
}

export function applyGroupToSearchParams(
  params: URLSearchParams,
  range: DateOnlyRange,
  requested: ReportSeriesGroup | null
) {
  const group = resolveReportSeriesGroup(range, requested)

  if (group === DEFAULT_REPORT_SERIES_GROUP) {
    params.delete("group")
    return
  }

  params.set("group", group)
}

export function fillRevenueExpenseSeries(
  range: DateOnlyRange,
  group: ReportSeriesGroup,
  points: RevenueExpensePoint[]
): RevenueExpensePoint[] {
  const byDate = new Map(points.map((point) => [point.date, point]))

  return listSeriesBucketStarts(range, group).map((date) => {
    const point = byDate.get(date)

    return {
      date,
      income: point?.income ?? "0.00",
      expense: point?.expense ?? "0.00",
    }
  })
}

export function isRevenueExpenseSeriesEmpty(points: RevenueExpensePoint[]) {
  return points.every(
    (point) =>
      canonicalAmountToCents(point.income) === 0 &&
      canonicalAmountToCents(point.expense) === 0
  )
}

export function formatSeriesSubtitle(
  range: DateOnlyRange,
  group: ReportSeriesGroup
) {
  const dates = rangeDates(range)

  if (!dates) {
    return ""
  }

  if (group === "day" && isCalendarMonthRange(range)) {
    return `Movimentações diárias de ${format(dates.from, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}`
  }

  return `Movimentações de ${format(dates.from, "dd/MM/yyyy")} a ${format(dates.to, "dd/MM/yyyy")}`
}

export function formatSeriesAxisTick(
  value: string,
  group: ReportSeriesGroup,
  range: DateOnlyRange
) {
  const date = parseDateValue(value)

  if (!date) {
    return value
  }

  if (group === "day") {
    const dates = rangeDates(range)

    if (
      dates &&
      isSameMonth(dates.from, dates.to) &&
      isSameYear(dates.from, dates.to)
    ) {
      return String(date.getDate())
    }

    return format(date, "d MMM", { locale: ptBR })
  }

  if (group === "month") {
    return format(date, "dd 'de' MMM 'de' yy", { locale: ptBR })
  }

  if (group === "quarter") {
    const quarter = Math.floor(date.getMonth() / 3) + 1
    return `${quarter}º tri. ${format(date, "yy")}`
  }

  return format(date, "yyyy")
}

export function formatSeriesTooltipLabel(
  value: string,
  group: ReportSeriesGroup
) {
  const date = parseDateValue(value)

  if (!date) {
    return value
  }

  if (group === "day") {
    return format(date, "d 'de' MMMM 'de' yyyy", { locale: ptBR })
  }

  if (group === "month") {
    return capitalize(format(date, "MMMM 'de' yyyy", { locale: ptBR }))
  }

  if (group === "quarter") {
    const quarter = Math.floor(date.getMonth() / 3) + 1
    return `${quarter}º trimestre de ${date.getFullYear()}`
  }

  return format(date, "yyyy")
}
