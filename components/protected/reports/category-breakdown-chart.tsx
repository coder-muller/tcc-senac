"use client"

import { useMemo, useState } from "react"
import { ChartPieIcon } from "lucide-react"
import { Cell, Pie, PieChart } from "recharts"

import { useReportCategoryBreakdown } from "@/hooks/use-report-category-breakdown"
import type { TransactionType } from "@/lib/db/schema"
import { formatPeriodLabel } from "@/lib/finances/period"
import { formatBRL } from "@/lib/formatters"
import {
  buildCategoryBreakdown,
  isCategoryBreakdownEmpty,
  type CategoryBreakdownSlice,
} from "@/lib/reports/categories"
import { cn } from "@/lib/utils"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"

import { ReportsErrorState } from "./error-state"
import { ReportTypeToggle } from "./report-type-toggle"

const TYPE_COPY: Record<
  TransactionType,
  { emptyTitle: string; emptyDescription: string }
> = {
  EXPENSE: {
    emptyTitle: "Nenhuma despesa neste período",
    emptyDescription: "Quando houver despesas, as categorias aparecem aqui.",
  },
  INCOME: {
    emptyTitle: "Nenhuma receita neste período",
    emptyDescription: "Quando houver receitas, as categorias aparecem aqui.",
  },
}

function formatSlicePercent(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "percent",
    minimumFractionDigits: value % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 1,
  }).format(value / 100)
}

function ChartPlotSkeleton() {
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center gap-6 xl:flex-row xl:items-center xl:gap-5">
      <Skeleton className="size-[176px] shrink-0 rounded-full" />
      <div className="flex w-full flex-col gap-2">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-9 w-full rounded-lg" />
        ))}
      </div>
    </div>
  )
}

type CategoryDonutProps = {
  slices: CategoryBreakdownSlice[]
  totalAmount: string
  activeKey: string | null
  onActiveKeyChange: (key: string | null) => void
}

function CategoryDonut({
  slices,
  totalAmount,
  activeKey,
  onActiveKeyChange,
}: CategoryDonutProps) {
  const chartData = slices.map((slice) => ({
    key: slice.key,
    label: slice.label,
    value: slice.cents / 100,
    color: slice.color,
  }))
  const chartConfig: ChartConfig = Object.fromEntries(
    slices.map((slice) => [
      slice.key,
      { label: slice.label, color: slice.color },
    ])
  )
  const activeIndex = slices.findIndex((slice) => slice.key === activeKey)
  const activeSlice = activeIndex >= 0 ? slices[activeIndex] : undefined

  return (
    <div className="relative mx-auto size-[176px] shrink-0">
      <ChartContainer
        config={chartConfig}
        className="aspect-square size-[176px]"
      >
        <PieChart>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="label"
            innerRadius={58}
            outerRadius={(dataPoint: { key?: string }) =>
              dataPoint.key === activeKey ? 88 : 82
            }
            paddingAngle={slices.length > 1 ? 2.4 : 0}
            stroke="var(--card)"
            strokeWidth={2}
            isAnimationActive="auto"
            animationDuration={220}
            animationEasing="ease-out"
            onMouseEnter={(data) => {
              const key = (data.payload as { key?: string } | undefined)?.key
              if (key) {
                onActiveKeyChange(key)
              }
            }}
            onMouseLeave={() => onActiveKeyChange(null)}
          >
            {chartData.map((item, index) => (
              <Cell
                key={item.key}
                fill={item.color}
                fillOpacity={activeKey && item.key !== activeKey ? 0.38 : 1}
                className="cursor-pointer transition-[fill-opacity] duration-150 ease-out outline-none motion-reduce:transition-none"
                onMouseEnter={() => onActiveKeyChange(item.key)}
                onFocus={() => onActiveKeyChange(item.key)}
                tabIndex={0}
                aria-label={`${item.label}, ${formatBRL(item.value)}, ${formatSlicePercent(slices[index]?.percent ?? 0)}`}
              />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
        <span className="max-w-[7.5rem] truncate text-[11px] leading-none text-muted-foreground">
          {activeSlice?.label ?? "Total"}
        </span>
        <span className="mt-1.5 font-heading text-base font-semibold tracking-tight tabular-nums">
          {formatBRL(activeSlice?.amount ?? totalAmount)}
        </span>
      </div>
    </div>
  )
}

type CategorySliceListProps = {
  slices: CategoryBreakdownSlice[]
  activeKey: string | null
  onActiveKeyChange: (key: string | null) => void
}

function CategorySliceList({
  slices,
  activeKey,
  onActiveKeyChange,
}: CategorySliceListProps) {
  return (
    <ul className="flex min-w-0 flex-1 flex-col gap-1">
      {slices.map((slice) => {
        const selected = slice.key === activeKey

        return (
          <li key={slice.key}>
            <button
              type="button"
              className={cn(
                "flex w-full min-w-0 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left",
                "transition-colors duration-150 ease-out motion-reduce:transition-none",
                "hover:bg-muted/70",
                "focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
                "active:scale-[0.99]",
                selected && "bg-muted"
              )}
              onMouseEnter={() => onActiveKeyChange(slice.key)}
              onMouseLeave={() => onActiveKeyChange(null)}
              onFocus={() => onActiveKeyChange(slice.key)}
              onBlur={() => onActiveKeyChange(null)}
            >
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: slice.color }}
              />
              <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                {slice.label}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {formatSlicePercent(slice.percent)}
              </span>
              <span className="shrink-0 text-sm font-medium tabular-nums">
                {formatBRL(slice.amount)}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

type CategoryBreakdownChartProps = {
  enabled: boolean
  className?: string
}

export function CategoryBreakdownChart({
  enabled,
  className,
}: CategoryBreakdownChartProps) {
  const [type, setType] = useState<TransactionType>("EXPENSE")
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const { from, to, rows, errorBreakdown, refetchBreakdown } =
    useReportCategoryBreakdown({ enabled, type })

  const breakdown = useMemo(
    () => (rows ? buildCategoryBreakdown(rows) : null),
    [rows]
  )
  const isEmpty = rows ? isCategoryBreakdownEmpty(rows) : false
  const copy = TYPE_COPY[type]

  function handleTypeChange(nextType: TransactionType) {
    setType(nextType)
    setActiveKey(null)
  }

  return (
    <Card className={cn("h-full shadow-none", className)}>
      <CardHeader className="items-center gap-4 max-sm:flex max-sm:flex-col max-sm:items-stretch">
        <div className="flex min-w-0 flex-col gap-1">
          <CardTitle>Por categoria</CardTitle>
          <CardDescription>{formatPeriodLabel({ from, to })}</CardDescription>
        </div>
        <CardAction className="self-center max-sm:col-start-1 max-sm:row-start-2 max-sm:w-full max-sm:self-start max-sm:justify-self-stretch">
          <ReportTypeToggle value={type} onChange={handleTypeChange} />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        {!rows && !errorBreakdown ? <ChartPlotSkeleton /> : null}

        {errorBreakdown ? (
          <ReportsErrorState
            className="min-h-[280px] border-0"
            title="Não foi possível carregar o gráfico"
            onRetry={() => void refetchBreakdown()}
          />
        ) : null}

        {rows && isEmpty ? (
          <Empty className="min-h-[280px] border-0">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ChartPieIcon />
              </EmptyMedia>
              <EmptyTitle>{copy.emptyTitle}</EmptyTitle>
              <EmptyDescription>{copy.emptyDescription}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : null}

        {breakdown && !isEmpty && !errorBreakdown ? (
          <div className="flex min-h-[280px] flex-1 flex-col items-center justify-center gap-6 xl:flex-row xl:items-center xl:gap-5">
            <CategoryDonut
              slices={breakdown.slices}
              totalAmount={breakdown.totalAmount}
              activeKey={activeKey}
              onActiveKeyChange={setActiveKey}
            />
            <CategorySliceList
              slices={breakdown.slices}
              activeKey={activeKey}
              onActiveKeyChange={setActiveKey}
            />
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
