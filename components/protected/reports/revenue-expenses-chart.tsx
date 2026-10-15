"use client"

import { useMemo, useState } from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts"

import { useReportSeries } from "@/hooks/use-report-series"
import { formatPeriodLabel, isCalendarMonthRange } from "@/lib/finances/period"
import {
  canonicalAmountToCents,
  formatBRL,
  parseDateValue,
} from "@/lib/formatters"
import {
  formatSeriesAxisTick,
  formatSeriesTooltipLabel,
  isRevenueExpenseSeriesEmpty,
  REPORT_GROUP_LABEL,
  type ReportSeriesGroup,
} from "@/lib/reports/series"
import { cn } from "@/lib/utils"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"

import { ReportsSeriesEmptyState } from "./empty-state"
import { ReportsErrorState } from "./error-state"
import { ReportGroupToggle } from "./report-group-toggle"

function SeriesLegend() {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
      {(["income", "expense"] as const).map((key) => (
        <li key={key} className="flex items-center gap-2">
          <span
            aria-hidden
            className="size-2 rounded-full"
            style={{ backgroundColor: chartConfig[key].color }}
          />
          {chartConfig[key].label}
        </li>
      ))}
    </ul>
  )
}

/** The first two of the chart ramp, so the two series read as two series and
 *  not as a verdict. Income rises from the baseline and expenses hang below it,
 *  so one column per bucket shows both and the gap between them is the result. */
const chartConfig = {
  income: {
    label: "Receitas",
    color: "var(--chart-1)",
  },
  expense: {
    label: "Despesas",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig

type ChartPoint = {
  date: string
  income: number
  /** Negative, so the bar hangs below the baseline. */
  expense: number
}

function monthAxisTicks(dates: string[]) {
  const last = dates.at(-1)
  if (!last) return dates

  return dates.filter((value, index) => {
    const day = parseDateValue(value)?.getDate()
    return (
      index === 0 ||
      value === last ||
      day === 1 ||
      day === 5 ||
      day === 10 ||
      day === 15 ||
      day === 20 ||
      day === 25
    )
  })
}

function ChartPlotSkeleton() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-4 w-40" />
        </div>
        <Skeleton className="h-5 w-48" />
      </div>
      <Skeleton className="h-[260px] w-full" />
      <Skeleton className="h-4 w-44" />
    </div>
  )
}

function SeriesHeader({
  label,
  amount,
  detail,
  group,
  range,
  onGroupChange,
}: {
  label: string
  amount: number
  detail: string
  group: ReportSeriesGroup
  range: { from: string; to: string }
  onGroupChange: (group: ReportSeriesGroup) => void
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-sm font-medium">{label}</p>
        <p
          className={cn(
            "font-heading text-3xl font-semibold tracking-tight tabular-nums",
            amount < 0 && "text-destructive"
          )}
        >
          {formatBRL(amount)}
        </p>
        <p className="truncate text-sm text-muted-foreground tabular-nums">
          {detail}
        </p>
      </div>
      <ReportGroupToggle value={group} range={range} onChange={onGroupChange} />
    </div>
  )
}

type RevenueExpensesChartProps = {
  enabled: boolean
}

export function RevenueExpensesChart({ enabled }: RevenueExpensesChartProps) {
  const {
    from,
    to,
    group,
    handleGroupChange,
    series,
    errorSeries,
    refetchSeries,
  } = useReportSeries({ enabled })
  const [activeDate, setActiveDate] = useState<string | null>(null)

  const range = { from, to }
  const periodLabel = formatPeriodLabel(range)
  const chartData: ChartPoint[] = (series ?? []).map((point) => ({
    date: point.date,
    income: canonicalAmountToCents(point.income) / 100,
    expense: -canonicalAmountToCents(point.expense) / 100,
  }))
  const totals = useMemo(
    () =>
      chartData.reduce(
        (acc, point) => ({
          income: acc.income + point.income,
          expense: acc.expense - point.expense,
        }),
        { income: 0, expense: 0 }
      ),
    [chartData]
  )
  const activePoint = chartData.find((point) => point.date === activeDate)
  const heroAmount = activePoint
    ? activePoint.income + activePoint.expense
    : totals.income - totals.expense
  const heroLabel = activePoint
    ? formatSeriesTooltipLabel(activePoint.date, group)
    : "Receitas x despesas"
  const heroDetail = activePoint
    ? `Receitas ${formatBRL(activePoint.income)} · Despesas ${formatBRL(-activePoint.expense)}`
    : `${periodLabel} · ${REPORT_GROUP_LABEL[group]}`
  const isEmpty = series ? isRevenueExpenseSeriesEmpty(series) : false
  const dailyMonthTicks =
    group === "day" && isCalendarMonthRange(range)
      ? monthAxisTicks(chartData.map((point) => point.date))
      : undefined

  return (
    <section
      aria-label="Receitas x despesas"
      className="flex flex-col gap-8 rounded-2xl border bg-card p-5 shadow-xs sm:p-7"
    >
      {!series && !errorSeries ? <ChartPlotSkeleton /> : null}

      {errorSeries ? (
        <ReportsErrorState
          className="min-h-[240px] border-0"
          title="Não foi possível carregar o gráfico"
          onRetry={() => void refetchSeries()}
        />
      ) : null}

      {series && isEmpty ? (
        <div className="flex flex-col gap-8">
          <SeriesHeader
            label="Receitas x despesas"
            amount={0}
            detail={periodLabel}
            group={group}
            range={range}
            onGroupChange={handleGroupChange}
          />
          <ReportsSeriesEmptyState className="border-0 py-8" />
        </div>
      ) : null}

      {series && !isEmpty && !errorSeries ? (
        <div className="flex flex-col gap-8">
          <SeriesHeader
            label={heroLabel}
            amount={heroAmount}
            detail={heroDetail}
            group={group}
            range={range}
            onGroupChange={handleGroupChange}
          />
          <div className="flex flex-col gap-4">
            <ChartContainer
              config={chartConfig}
              className="aspect-auto h-[260px] w-full"
            >
              <BarChart
                accessibilityLayer
                data={chartData}
                stackOffset="sign"
                barCategoryGap="24%"
                margin={{ top: 4, right: 4, left: 4, bottom: 0 }}
                onMouseMove={(state) => {
                  const next =
                    typeof state.activeLabel === "string"
                      ? state.activeLabel
                      : null
                  setActiveDate(next)
                }}
                onMouseLeave={() => setActiveDate(null)}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--border)"
                  strokeOpacity={0.5}
                  strokeDasharray="2 4"
                />
                <YAxis hide domain={["auto", "auto"]} />
                <ReferenceLine
                  y={0}
                  stroke="var(--foreground)"
                  strokeOpacity={0.18}
                />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={16}
                  ticks={dailyMonthTicks}
                  tickFormatter={(value) =>
                    formatSeriesAxisTick(String(value), group, range)
                  }
                />
                <Bar
                  dataKey="income"
                  stackId="flow"
                  fill="var(--color-income)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={20}
                  isAnimationActive="auto"
                  animationBegin={0}
                  animationDuration={600}
                  animationEasing="ease-out"
                >
                  {chartData.map((point) => (
                    <Cell
                      key={`income-${point.date}`}
                      fillOpacity={
                        activeDate && point.date !== activeDate ? 0.28 : 1
                      }
                    />
                  ))}
                </Bar>
                <Bar
                  dataKey="expense"
                  stackId="flow"
                  fill="var(--color-expense)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={20}
                  isAnimationActive="auto"
                  animationBegin={140}
                  animationDuration={600}
                  animationEasing="ease-out"
                >
                  {chartData.map((point) => (
                    <Cell
                      key={`expense-${point.date}`}
                      fillOpacity={
                        activeDate && point.date !== activeDate ? 0.28 : 1
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
            <SeriesLegend />
          </div>
        </div>
      ) : null}
    </section>
  )
}
