"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"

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
  MAX_NAMED_CATEGORY_SLICES,
  OTHER_CATEGORY_KEY,
  parseReportCategoryKey,
  REPORT_CATEGORY_PARAM,
  UNCATEGORIZED_CATEGORY_KEY,
  UNCATEGORIZED_CATEGORY_LABEL,
  type CategoryBreakdownSlice,
} from "@/lib/reports/categories"
import { cn } from "@/lib/utils"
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

const ROW_STAGGER_MS = 40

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
      <div className="flex flex-col gap-5">
        <Skeleton className="h-10 w-full rounded-md" />
        <div className="grid gap-x-8 gap-y-1 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 py-2.5">
              <Skeleton className="size-2.5 rounded-full" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

type CategoryRibbonProps = {
  slices: CategoryBreakdownSlice[]
  highlightKey: string | null
  onActiveKeyChange: (key: string | null) => void
  onSelect: (key: string) => void
}

/**
 * The whole period as one strip, each category taking its share of the width.
 * It is a pointer shortcut only: the list below carries the same choices to
 * keyboards and screen readers, so the strip stays out of the tab order.
 *
 * Segments are keyed by rank, not by category, and every slot always exists:
 * switching between income and expenses, or to another period, reshapes the
 * same five segments instead of drawing a new strip. An unused slot collapses
 * to nothing, its leading gap included.
 */
function CategoryRibbon({
  slices,
  highlightKey,
  onActiveKeyChange,
  onSelect,
}: CategoryRibbonProps) {
  return (
    <div
      aria-hidden
      style={{ animationDelay: "120ms" }}
      className="flex h-10 animate-bar-draw motion-reduce:animate-quiet-fade"
    >
      {Array.from({ length: MAX_NAMED_CATEGORY_SLICES }, (_, index) => {
        const slice = slices[index]

        return (
          <div
            key={index}
            className={cn(
              "rounded-md border-transparent bg-clip-padding",
              "[transition:opacity_150ms_var(--ease-out-strong),flex-grow_500ms_var(--ease-in-out-strong),min-width_500ms_var(--ease-in-out-strong),background-color_500ms_var(--ease-in-out-strong),border-width_500ms_var(--ease-in-out-strong)]",
              "motion-reduce:[transition:opacity_150ms_ease-out]",
              slice && "cursor-pointer"
            )}
            style={{
              flexGrow: slice ? Math.max(slice.percent, 0.1) : 0,
              flexBasis: 0,
              minWidth: slice ? 4 : 0,
              borderInlineStartWidth: slice && index > 0 ? 2 : 0,
              backgroundColor:
                slice?.color ??
                slices.at(-1)?.color ??
                "var(--muted-foreground)",
              opacity:
                highlightKey && slice && slice.key !== highlightKey ? 0.28 : 1,
            }}
            onMouseEnter={() => onActiveKeyChange(slice?.key ?? null)}
            onClick={() => (slice ? onSelect(slice.key) : undefined)}
          />
        )
      })}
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
    <ul className="grid min-w-0 gap-x-8 md:grid-cols-2">
      {slices.map((slice, index) => {
        const highlighted = slice.key === highlightKey
        const selected = slice.key === selectedKey
        const dimmed = Boolean(highlightKey) && !highlighted

        return (
          <li
            key={slice.key}
            style={{ animationDelay: `${240 + index * ROW_STAGGER_MS}ms` }}
            className="min-w-0 animate-rise motion-reduce:animate-quiet-fade"
          >
            <button
              type="button"
              aria-pressed={selected}
              aria-label={`${slice.label}, ${formatBRL(slice.amount)}, ${formatSlicePercent(slice.percent)}`}
              className={cn(
                "-mx-2 flex w-[calc(100%+1rem)] min-w-0 cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 text-left text-sm outline-none",
                "transition-[opacity,background-color] duration-150 ease-out motion-reduce:transition-none",
                "hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring/50",
                selected && "bg-muted/60",
                dimmed && "opacity-40"
              )}
              onMouseEnter={() => onActiveKeyChange(slice.key)}
              onFocus={() => onActiveKeyChange(slice.key)}
              onClick={() => onSelect(slice.key)}
            >
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: slice.color }}
              />
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-foreground",
                  selected && "font-medium"
                )}
              >
                {slice.label}
              </span>
              <span className="shrink-0 text-foreground tabular-nums">
                {formatBRL(slice.amount)}
              </span>
              <span className="w-12 shrink-0 text-right text-muted-foreground tabular-nums">
                {formatSlicePercent(slice.percent)}
              </span>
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
    <section
      aria-label="Categorias"
      className={cn(
        "flex flex-col gap-8 rounded-2xl border bg-card p-5 shadow-xs sm:p-7",
        className
      )}
    >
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
              <p className="text-sm font-medium">Categorias</p>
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
              <p className="text-sm font-medium">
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
            className="flex flex-col gap-5"
            onMouseLeave={() => setActiveKey(null)}
          >
            <CategoryRibbon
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
    </section>
  )
}
