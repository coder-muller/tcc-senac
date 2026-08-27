"use client"

import { useMemo, useState, type CSSProperties } from "react"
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
import { Card, CardContent } from "@/components/ui/card"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"

import { ReportsErrorState } from "./error-state"
import { ReportTypeToggle } from "./report-type-toggle"

const TYPE_COPY: Record<
  TransactionType,
  { emptyTitle: string; emptyDescription: string }
> = {
  EXPENSE: {
    emptyTitle: "Nenhuma despesa neste período",
    emptyDescription: "Categorias de despesa aparecem aqui.",
  },
  INCOME: {
    emptyTitle: "Nenhuma receita neste período",
    emptyDescription: "Categorias de receita aparecem aqui.",
  },
}

function formatSlicePercent(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "percent",
    minimumFractionDigits: value % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 1,
  }).format(value / 100)
}

function categoryCountLabel(count: number) {
  return count === 1 ? "1 categoria" : `${count} categorias`
}

const DONUT_SIZE_MIN_REM = 11
const DONUT_SIZE_MAX_REM = 16

function donutSizeRem(count: number) {
  const t = Math.min(1, Math.max(0, (count - 2) / 3))

  return DONUT_SIZE_MIN_REM + (DONUT_SIZE_MAX_REM - DONUT_SIZE_MIN_REM) * t
}

function ChartPlotSkeleton() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-4 w-36" />
        </div>
        <Skeleton className="h-5 w-36" />
      </div>
      <div className="grid gap-8 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center">
        <div className="flex items-center justify-center">
          <Skeleton
            className="aspect-square rounded-full"
            style={{
              width: `${DONUT_SIZE_MAX_REM}rem`,
              height: `${DONUT_SIZE_MAX_REM}rem`,
            }}
          />
        </div>
        <div className="flex flex-col gap-5">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex flex-col gap-2">
              <div className="flex justify-between">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-24" />
              </div>
              <Skeleton className="h-[3px] w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

type CategoryDonutProps = {
  slices: CategoryBreakdownSlice[]
  activeKey: string | null
  onActiveKeyChange: (key: string | null) => void
}

function CategoryDonut({
  slices,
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

  const sizeRem = donutSizeRem(slices.length)

  return (
    <div className="flex items-center justify-center">
      <div
        className="aspect-square transition-[width,height] duration-200 ease-out-strong motion-reduce:transition-none"
        style={{ width: `${sizeRem}rem`, height: `${sizeRem}rem` }}
      >
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-full w-full"
          initialDimension={{ width: 256, height: 256 }}
        >
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="label"
              cx="50%"
              cy="50%"
              startAngle={90}
              endAngle={-270}
              innerRadius="66%"
              outerRadius={(dataPoint: { key?: string }) =>
                dataPoint.key === activeKey ? "90%" : "82%"
              }
              paddingAngle={slices.length > 1 ? 3 : 0}
              cornerRadius={3}
              stroke="none"
              isAnimationActive="auto"
              animationBegin={0}
              animationDuration={200}
              animationEasing="ease-out"
              onMouseEnter={(data) => {
                const key = (data.payload as { key?: string } | undefined)?.key
                if (key) {
                  onActiveKeyChange(key)
                }
              }}
            >
              {chartData.map((item, index) => (
                <Cell
                  key={item.key}
                  fill={item.color}
                  fillOpacity={activeKey && item.key !== activeKey ? 0.28 : 1}
                  className="cursor-pointer transition-[fill-opacity] duration-150 ease-out outline-none motion-reduce:transition-none"
                  onMouseEnter={() => onActiveKeyChange(item.key)}
                  aria-label={`${item.label}, ${formatBRL(item.value)}, ${formatSlicePercent(slices[index]?.percent ?? 0)}`}
                />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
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
    <ul className="flex min-w-0 flex-col">
      {slices.map((slice) => {
        const selected = slice.key === activeKey
        const dimmed = Boolean(activeKey) && !selected

        return (
          <li key={slice.key}>
            <button
              type="button"
              className={cn(
                "flex w-full min-w-0 flex-col gap-2 py-3 text-left outline-none",
                "transition-opacity duration-150 ease-out motion-reduce:transition-none",
                "focus-visible:opacity-100",
                dimmed && "opacity-40"
              )}
              onMouseEnter={() => onActiveKeyChange(slice.key)}
              onFocus={() => onActiveKeyChange(slice.key)}
            >
              <div className="flex items-baseline justify-between gap-4">
                <span className="min-w-0 truncate text-sm text-foreground">
                  {slice.label}
                </span>
                <span className="shrink-0 text-sm text-foreground tabular-nums">
                  {formatBRL(slice.amount)}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="h-0.5 min-w-0 flex-1 overflow-hidden bg-border">
                  <div
                    className="h-full w-full origin-left transition-transform duration-200 ease-out-strong motion-reduce:transition-none starting:scale-x-0 motion-reduce:starting:scale-x-(--bar-scale)"
                    style={
                      {
                        "--bar-scale": Math.max(slice.percent, 1.2) / 100,
                        transform: "scaleX(var(--bar-scale))",
                        backgroundColor: slice.color,
                      } as CSSProperties
                    }
                  />
                </div>
                <span className="w-12 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                  {formatSlicePercent(slice.percent)}
                </span>
              </div>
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
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const {
    from,
    to,
    type,
    handleTypeChange,
    rows,
    errorBreakdown,
    refetchBreakdown,
  } = useReportCategoryBreakdown({ enabled })
  const [activeType, setActiveType] = useState(type)

  if (type !== activeType) {
    setActiveType(type)
    setActiveKey(null)
  }

  const breakdown = useMemo(
    () => (rows ? buildCategoryBreakdown(rows) : null),
    [rows]
  )
  const isEmpty = rows ? isCategoryBreakdownEmpty(rows) : false
  const copy = TYPE_COPY[type]
  const activeSlice = breakdown?.slices.find((slice) => slice.key === activeKey)
  const periodLabel = formatPeriodLabel({ from, to })

  return (
    <Card className={cn("shadow-none", className)}>
      <CardContent className="gap-8">
        {!rows && !errorBreakdown ? <ChartPlotSkeleton /> : null}

        {errorBreakdown ? (
          <ReportsErrorState
            className="min-h-[220px] border-0"
            title="Não foi possível carregar o gráfico"
            onRetry={() => void refetchBreakdown()}
          />
        ) : null}

        {rows && isEmpty ? (
          <div className="flex min-h-[180px] flex-col justify-between gap-8">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-sm text-muted-foreground">Categorias</p>
                <p className="font-heading text-3xl font-semibold tracking-tight tabular-nums">
                  {formatBRL("0.00")}
                </p>
                <p className="text-sm text-muted-foreground">{periodLabel}</p>
              </div>
              <ReportTypeToggle value={type} onChange={handleTypeChange} />
            </div>
            <p className="text-sm text-muted-foreground">
              {copy.emptyTitle}. {copy.emptyDescription}
            </p>
          </div>
        ) : null}

        {breakdown && !isEmpty && !errorBreakdown ? (
          <div className="flex flex-col gap-8">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-sm text-muted-foreground">
                  {activeSlice?.label ?? "Categorias"}
                </p>
                <p className="font-heading text-3xl font-semibold tracking-tight tabular-nums">
                  {formatBRL(activeSlice?.amount ?? breakdown.totalAmount)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {activeSlice
                    ? `${formatSlicePercent(activeSlice.percent)} do total`
                    : `${periodLabel} · ${categoryCountLabel(breakdown.slices.length)}`}
                </p>
              </div>
              <ReportTypeToggle value={type} onChange={handleTypeChange} />
            </div>
            <div
              className="grid gap-8 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center"
              onMouseLeave={() => setActiveKey(null)}
            >
              <CategoryDonut
                slices={breakdown.slices}
                activeKey={activeKey}
                onActiveKeyChange={setActiveKey}
              />
              <CategorySliceList
                slices={breakdown.slices}
                activeKey={activeKey}
                onActiveKeyChange={setActiveKey}
              />
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
