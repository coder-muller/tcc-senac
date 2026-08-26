"use client"

import { ChartColumnIcon } from "lucide-react"
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts"

import { useReportSeries } from "@/hooks/use-report-series"
import { isCalendarMonthRange } from "@/lib/finances/period"
import {
  canonicalAmountToCents,
  formatBRL,
  parseDateValue,
} from "@/lib/formatters"
import {
  formatSeriesAxisTick,
  formatSeriesSubtitle,
  formatSeriesTooltipLabel,
  isReportGroupEnabled,
  isRevenueExpenseSeriesEmpty,
  REPORT_GROUP_DISABLED_HINT,
  REPORT_GROUP_LABEL,
  REPORT_GROUP_SHORT_LABEL,
  REPORT_SERIES_GROUPS,
  type ReportSeriesGroup,
} from "@/lib/reports/series"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

import { ReportsErrorState } from "./error-state"

const chartConfig = {
  income: {
    label: "Receitas",
    color: "var(--chart-2)",
  },
  expense: {
    label: "Despesas",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig

const DATA_KEY_LABELS: Record<string, string> = {
  income: "Receitas",
  expense: "Despesas",
}

type ChartPoint = {
  date: string
  income: number
  expense: number
}

function RevenueExpensesTooltip({
  active,
  payload,
  group,
}: {
  active?: boolean
  payload?: ReadonlyArray<{
    dataKey?: unknown
    value?: unknown
    color?: string
    payload?: ChartPoint
  }>
  group: ReportSeriesGroup
}) {
  if (!active || !payload?.length) return null

  const data = payload[0]?.payload as ChartPoint | undefined
  if (!data) return null

  const dateLabel = formatSeriesTooltipLabel(data.date, group)

  return (
    <div className="min-w-[200px] rounded-xl border border-border/50 bg-popover px-4 py-3 text-popover-foreground shadow-xl">
      <p className="mb-2.5 border-b border-border/50 pb-2 text-xs font-medium text-muted-foreground">
        {dateLabel}
      </p>
      <div className="flex flex-col gap-1.5">
        {payload.map((item, index) => {
          const key = typeof item.dataKey === "string" ? item.dataKey : ""
          const amount =
            typeof item.value === "number"
              ? item.value
              : Number(item.value ?? 0)

          return (
            <div
              key={index}
              className="flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-2">
                <div
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-sm text-foreground">
                  {DATA_KEY_LABELS[key] ?? key}
                </span>
              </div>
              <span className="text-sm font-semibold text-foreground tabular-nums">
                {formatBRL(Number.isFinite(amount) ? amount : 0)}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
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
    <div className="flex h-[280px] flex-col justify-end gap-3">
      <Skeleton className="h-full w-full rounded-lg" />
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

  const range = { from, to }
  const subtitle = formatSeriesSubtitle(range, group)
  const chartData: ChartPoint[] = (series ?? []).map((point) => ({
    date: point.date,
    income: canonicalAmountToCents(point.income) / 100,
    expense: canonicalAmountToCents(point.expense) / 100,
  }))
  const isEmpty = series ? isRevenueExpenseSeriesEmpty(series) : false
  const dailyMonthTicks =
    group === "day" && isCalendarMonthRange(range)
      ? monthAxisTicks(chartData.map((point) => point.date))
      : undefined

  return (
    <Card className="shadow-none">
      <CardHeader className="gap-4 max-sm:grid-cols-1 sm:items-start">
        <div className="flex min-w-0 flex-col gap-1">
          <CardTitle>Receitas x despesas</CardTitle>
          <CardDescription>{subtitle}</CardDescription>
        </div>
        <CardAction className="max-sm:col-start-1 max-sm:row-start-2 max-sm:justify-self-start">
          <ToggleGroup
            value={[group]}
            variant="outline"
            size="sm"
            spacing={2}
            aria-label="Agrupamento do gráfico"
            onValueChange={(next) => {
              const selected = next[0]
              if (
                selected === "day" ||
                selected === "month" ||
                selected === "quarter" ||
                selected === "year"
              ) {
                handleGroupChange(selected)
              }
            }}
          >
            {REPORT_SERIES_GROUPS.map((value) => {
              const isEnabled = isReportGroupEnabled(range, value)

              if (isEnabled) {
                return (
                  <ToggleGroupItem
                    key={value}
                    value={value}
                    disabled={!isEnabled}
                    aria-label={REPORT_GROUP_LABEL[value]}
                    className="px-2.5 disabled:pointer-events-auto sm:px-3"
                  >
                    <span className="sm:hidden" aria-hidden="true">
                      {REPORT_GROUP_SHORT_LABEL[value]}
                    </span>
                    <span className="hidden sm:inline" aria-hidden="true">
                      {REPORT_GROUP_LABEL[value]}
                    </span>
                  </ToggleGroupItem>
                )
              }

              return (
                <Tooltip key={value}>
                  <TooltipTrigger
                    render={<span className="inline-flex cursor-not-allowed" />}
                  >
                    <ToggleGroupItem
                      value={value}
                      disabled={!isEnabled}
                      aria-label={REPORT_GROUP_LABEL[value]}
                      className="px-2.5 disabled:pointer-events-auto sm:px-3"
                    >
                      <span className="sm:hidden" aria-hidden="true">
                        {REPORT_GROUP_SHORT_LABEL[value]}
                      </span>
                      <span className="hidden sm:inline" aria-hidden="true">
                        {REPORT_GROUP_LABEL[value]}
                      </span>
                    </ToggleGroupItem>
                  </TooltipTrigger>
                  <TooltipContent>
                    {REPORT_GROUP_DISABLED_HINT[value]}
                  </TooltipContent>
                </Tooltip>
              )
            })}
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      <CardContent>
        {!series && !errorSeries ? <ChartPlotSkeleton /> : null}

        {errorSeries ? (
          <ReportsErrorState
            className="min-h-[280px] border-0"
            title="Não foi possível carregar o gráfico"
            onRetry={() => void refetchSeries()}
          />
        ) : null}

        {series && isEmpty ? (
          <Empty className="min-h-[280px] border-0">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ChartColumnIcon />
              </EmptyMedia>
              <EmptyTitle>Nenhuma movimentação neste período</EmptyTitle>
              <EmptyDescription>
                Quando houver receitas ou despesas, elas aparecem aqui.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : null}

        {series && !isEmpty && !errorSeries ? (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-[280px] w-full"
          >
            <BarChart
              accessibilityLayer
              data={chartData}
              margin={{ top: 8, right: 4, left: 4, bottom: 0 }}
            >
              <CartesianGrid
                vertical={false}
                strokeDasharray="3 3"
                stroke="var(--border)"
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
              <ChartTooltip
                cursor={{ fill: "var(--muted)" }}
                content={({ active, payload }) => (
                  <RevenueExpensesTooltip
                    active={active}
                    payload={payload}
                    group={group}
                  />
                )}
              />
              <Bar
                dataKey="income"
                fill="var(--color-income)"
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
              />
              <Bar
                dataKey="expense"
                fill="var(--color-expense)"
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
              />
            </BarChart>
          </ChartContainer>
        ) : null}
      </CardContent>
    </Card>
  )
}
