"use client"

import type { CSSProperties } from "react"
import dynamic from "next/dynamic"

import { useReportSummary } from "@/hooks/use-report-summary"
import { PeriodControl } from "@/components/protected/period-control"

import { CategoryBreakdownChart } from "./category-breakdown-chart"
import {
  ReportsBalanceSummary,
  ReportsBalanceSummarySkeleton,
} from "./balance-summary"
import { ReportsErrorState } from "./error-state"
import { ReportsLockedState } from "./locked-state"
import { RevenueExpensesPlotSkeleton } from "./revenue-expenses-chart-skeleton"

// recharts only loads with this chart; the fallback wears the chart's own
// section and loading skeleton, so nothing shifts when the real one lands.
const RevenueExpensesChart = dynamic(
  () =>
    import("./revenue-expenses-chart").then((mod) => mod.RevenueExpensesChart),
  {
    ssr: false,
    loading: () => (
      <section
        aria-label="Receitas x despesas"
        className="flex flex-col gap-8 rounded-2xl border bg-card p-5 shadow-xs sm:p-7"
      >
        <RevenueExpensesPlotSkeleton />
      </section>
    ),
  }
)

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

type ReportsPageProps = {
  canRead: boolean
  error?: string | null
}

export function ReportsPage({ canRead, error }: ReportsPageProps) {
  const showSummary = canRead && !error
  const {
    from,
    to,
    handlePeriodChange,
    summary,
    errorSummary,
    refetchSummary,
  } = useReportSummary({ enabled: Boolean(showSummary) })

  return (
    <div className="flex flex-col gap-6">
      <div
        className="flex list-enter flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        style={enterStyle(1)}
      >
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
            Relatórios
          </h1>
          <p className="text-sm text-pretty text-muted-foreground">
            Quanto entrou, quanto saiu e para onde foi.
          </p>
        </div>
        {showSummary ? (
          <PeriodControl
            from={from}
            to={to}
            onChange={handlePeriodChange}
            align="end"
            appearance="outlined"
            className="self-start sm:self-auto"
          />
        ) : null}
      </div>

      {error ? (
        <div className="list-enter" style={enterStyle(2)}>
          <ReportsErrorState description={error} />
        </div>
      ) : null}

      {!error && !canRead ? (
        <div className="list-enter" style={enterStyle(2)}>
          <ReportsLockedState />
        </div>
      ) : null}

      {showSummary && errorSummary ? (
        <div className="list-enter" style={enterStyle(2)}>
          <ReportsErrorState
            title="Não foi possível carregar os indicadores"
            onRetry={() => void refetchSummary()}
          />
        </div>
      ) : null}

      {showSummary && !errorSummary ? (
        <div className="list-enter" style={enterStyle(2)}>
          {!summary ? (
            <ReportsBalanceSummarySkeleton />
          ) : (
            <ReportsBalanceSummary
              from={from}
              to={to}
              income={summary.income}
              expense={summary.expense}
              balance={summary.balance}
            />
          )}
        </div>
      ) : null}

      {showSummary ? (
        <div className="flex flex-col gap-4">
          <div className="list-enter" style={enterStyle(3)}>
            <RevenueExpensesChart enabled />
          </div>
          <div className="list-enter" style={enterStyle(4)}>
            <CategoryBreakdownChart enabled />
          </div>
        </div>
      ) : null}
    </div>
  )
}
