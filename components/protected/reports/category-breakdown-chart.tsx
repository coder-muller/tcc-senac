"use client"

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { useSearchParams } from "next/navigation"
import { Cell, Pie, PieChart } from "recharts"

import { useCategoryTransactions } from "@/hooks/use-category-transactions"
import { useHotkey } from "@/hooks/use-hotkey"
import { useReportCategoryBreakdown } from "@/hooks/use-report-category-breakdown"
import type { TransactionType } from "@/lib/db/schema"
import { formatPeriodLabel } from "@/lib/finances/period"
import { formatBRL } from "@/lib/formatters"
import {
  buildCategoryBreakdown,
  categoryKeyToIds,
  isCategoryBreakdownEmpty,
  OTHER_CATEGORY_KEY,
  parseReportCategoryKey,
  REPORT_CATEGORY_PARAM,
  UNCATEGORIZED_CATEGORY_KEY,
  UNCATEGORIZED_CATEGORY_LABEL,
  type CategoryBreakdownSlice,
} from "@/lib/reports/categories"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"

import { CategoryPanelCollapse } from "./category-panel-collapse"
import { CategoryTransactionsPanel } from "./category-transactions-panel"
import { ReportsCategoryBreakdownEmptyState } from "./empty-state"
import { ReportsErrorState } from "./error-state"
import { ReportTypeToggle } from "./report-type-toggle"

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
  highlightKey: string | null
  onActiveKeyChange: (key: string | null) => void
  onSelect: (key: string) => void
}

function CategoryDonut({
  slices,
  highlightKey,
  onActiveKeyChange,
  onSelect,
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
                dataPoint.key === highlightKey ? "90%" : "82%"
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
                  fillOpacity={
                    highlightKey && item.key !== highlightKey ? 0.28 : 1
                  }
                  className="cursor-pointer transition-[fill-opacity] duration-150 ease-out outline-none motion-reduce:transition-none"
                  onMouseEnter={() => onActiveKeyChange(item.key)}
                  onClick={() => onSelect(item.key)}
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
  highlightKey: string | null
  selectedKey: string | null
  onActiveKeyChange: (key: string | null) => void
  onSelect: (key: string) => void
}

function CategorySliceList({
  slices,
  highlightKey,
  selectedKey,
  onActiveKeyChange,
  onSelect,
}: CategorySliceListProps) {
  return (
    <ul className="flex min-w-0 flex-col">
      {slices.map((slice) => {
        const highlighted = slice.key === highlightKey
        const selected = slice.key === selectedKey
        const dimmed = Boolean(highlightKey) && !highlighted

        return (
          <li key={slice.key}>
            <button
              type="button"
              aria-pressed={selected}
              className={cn(
                "flex w-full min-w-0 cursor-pointer flex-col gap-2 py-3 text-left outline-none",
                "transition-opacity duration-150 ease-out motion-reduce:transition-none",
                "focus-visible:opacity-100",
                dimmed && "opacity-40"
              )}
              onMouseEnter={() => onActiveKeyChange(slice.key)}
              onFocus={() => onActiveKeyChange(slice.key)}
              onClick={() => onSelect(slice.key)}
            >
              <div className="flex items-baseline justify-between gap-4">
                <span
                  className={cn(
                    "min-w-0 truncate text-sm text-foreground",
                    selected && "font-medium"
                  )}
                >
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

type OpenedPanel = {
  key: string
  signature: string
  type: TransactionType
  categoryIds: Array<string | null>
  label: string | null
  color: string | null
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
  const panelRef = useRef<HTMLDivElement>(null)
  const searchParams = useSearchParams()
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
  const periodLabel = formatPeriodLabel({ from, to })

  const selectedKeyFromUrl = parseReportCategoryKey(
    searchParams.get(REPORT_CATEGORY_PARAM)
  )
  const selectedSlice =
    breakdown?.slices.find((slice) => slice.key === selectedKeyFromUrl) ?? null

  // "Outras" only means something against the breakdown that produced it, so a
  // key that survived a period change without a slice is resolved by hand.
  const resolvedIds = selectedKeyFromUrl
    ? (selectedSlice?.categoryIds ?? categoryKeyToIds(selectedKeyFromUrl))
    : null
  const resolvedSignature = resolvedIds
    ? `${selectedKeyFromUrl}:${resolvedIds.join(",")}`
    : null

  // The last opened category outlives the closing animation, so the panel keeps
  // its rows and labels while the card shrinks instead of blanking out.
  const [openedPanel, setOpenedPanel] = useState<OpenedPanel | null>(null)

  if (
    selectedKeyFromUrl &&
    resolvedIds &&
    resolvedSignature !== openedPanel?.signature
  ) {
    setOpenedPanel({
      key: selectedKeyFromUrl,
      signature: resolvedSignature!,
      type,
      categoryIds: resolvedIds,
      label:
        selectedSlice?.label ??
        (selectedKeyFromUrl === UNCATEGORIZED_CATEGORY_KEY
          ? UNCATEGORIZED_CATEGORY_LABEL
          : null),
      color: selectedSlice?.color ?? null,
    })
  }

  // The panel outlives its own closing, but not a switch to the other type:
  // income and expense share no categories, so carrying the ids across would
  // only buy a request whose answer has nowhere to land.
  const categoryIds =
    openedPanel?.type === type ? openedPanel.categoryIds : null

  const {
    selectedKey,
    handleCategorySelect,
    transactions,
    isLoadingTransactions,
    isFetchingTransactions,
    isStaleSelection,
    errorTransactions,
    refetchTransactions,
    handlePageChange,
    page,
    limit,
    total,
    hasNextPage,
    hasPreviousPage,
  } = useCategoryTransactions({
    type,
    categoryIds,
    // The ids stay put through the closing animation so the rows do not blank
    // out, but a panel the URL no longer selects has nothing left to ask for.
    enabled: Boolean(selectedKeyFromUrl),
  })

  const isPanelOpen = Boolean(selectedKey) && openedPanel?.key === selectedKey

  // A stale "Outras" cannot be resolved; drop it once the breakdown arrives.
  useEffect(() => {
    if (!breakdown || selectedKey !== OTHER_CATEGORY_KEY || selectedSlice) {
      return
    }

    handleCategorySelect(null)
    // handleCategorySelect is derived from the current URL; omit to avoid loops.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run on breakdown changes
  }, [breakdown, selectedKey, selectedSlice])

  useHotkey({
    key: "Escape",
    handler: () => handleCategorySelect(null),
    enabled: isPanelOpen,
  })

  // Nudge the page only when the panel finished opening out of sight.
  function handlePanelOpened() {
    const panel = panelRef.current

    if (!panel) {
      return
    }

    const { top, bottom } = panel.getBoundingClientRect()

    if (top >= 0 && bottom <= window.innerHeight) {
      return
    }

    panel.scrollIntoView({
      block: "nearest",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    })
  }

  const highlightKey = activeKey ?? (isPanelOpen ? selectedKey : null)
  const highlightedSlice =
    breakdown?.slices.find((slice) => slice.key === highlightKey) ?? null
  const panelLabel =
    selectedSlice?.label ??
    openedPanel?.label ??
    transactions?.data[0]?.categoryName ??
    "Categoria"
  const panelColor =
    selectedSlice?.color ?? openedPanel?.color ?? "var(--muted-foreground)"
  const showsMixedCategories =
    openedPanel?.key === OTHER_CATEGORY_KEY ||
    openedPanel?.key === UNCATEGORIZED_CATEGORY_KEY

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
          <div className="flex flex-col gap-8">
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
            <ReportsCategoryBreakdownEmptyState
              type={type}
              className="border-0 py-8"
            />
          </div>
        ) : null}

        {breakdown && !isEmpty && !errorBreakdown ? (
          <div className="flex flex-col gap-8">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-sm text-muted-foreground">
                  {highlightedSlice?.label ?? "Categorias"}
                </p>
                <p className="font-heading text-3xl font-semibold tracking-tight tabular-nums">
                  {formatBRL(highlightedSlice?.amount ?? breakdown.totalAmount)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {highlightedSlice
                    ? `${formatSlicePercent(highlightedSlice.percent)} do total`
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
                highlightKey={highlightKey}
                onActiveKeyChange={setActiveKey}
                onSelect={handleCategorySelect}
              />
              <CategorySliceList
                slices={breakdown.slices}
                highlightKey={highlightKey}
                selectedKey={isPanelOpen ? selectedKey : null}
                onActiveKeyChange={setActiveKey}
                onSelect={handleCategorySelect}
              />
            </div>

            <div ref={panelRef} className="scroll-mb-24">
              <CategoryPanelCollapse
                open={isPanelOpen}
                onOpened={handlePanelOpened}
              >
                {openedPanel ? (
                  <CategoryTransactionsPanel
                    label={panelLabel}
                    color={panelColor}
                    type={type}
                    showCategory={showsMixedCategories}
                    transactions={transactions?.data ?? []}
                    total={total}
                    isLoading={isLoadingTransactions}
                    isFetching={isFetchingTransactions}
                    isStale={isStaleSelection}
                    hasError={Boolean(errorTransactions)}
                    onRetry={() => void refetchTransactions()}
                    page={page}
                    limit={limit}
                    hasNextPage={hasNextPage}
                    hasPreviousPage={hasPreviousPage}
                    onPageChange={handlePageChange}
                    onClose={() => handleCategorySelect(null)}
                  />
                ) : null}
              </CategoryPanelCollapse>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
