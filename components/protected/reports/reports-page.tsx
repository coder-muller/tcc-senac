"use client"

import type { CSSProperties } from "react"

import { useIsMobile } from "@/hooks/use-mobile"
import { useReportSummary } from "@/hooks/use-report-summary"
import { PeriodControl } from "@/components/protected/period-control"

import { ReportsErrorState } from "./error-state"
import { ReportsStatusCardsSkeleton } from "./loading-state"
import { ReportsLockedState } from "./locked-state"
import { ReportsStatusCards } from "./status-cards"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

type ReportsPageProps = {
  canRead: boolean
  error?: string | null
}

export function ReportsPage({ canRead, error }: ReportsPageProps) {
  const isMobile = useIsMobile()
  const showSummary = canRead && !error
  const {
    from,
    to,
    handlePeriodChange,
    summary,
    isLoadingSummary,
    errorSummary,
    refetchSummary,
  } = useReportSummary({ enabled: Boolean(showSummary) })

  return (
    <div className="flex flex-col gap-6">
      <div
        className="flex list-enter flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
        style={enterStyle(1)}
      >
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
            Relatórios
          </h1>
          <p className="text-sm text-pretty text-muted-foreground">
            Indicadores e relatórios da organização.
          </p>
        </div>
        {showSummary ? (
          <PeriodControl
            from={from}
            to={to}
            onChange={handlePeriodChange}
            align={isMobile ? "start" : "end"}
            className="self-start sm:-mr-2"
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
          {isLoadingSummary && !summary ? (
            <ReportsStatusCardsSkeleton />
          ) : (
            <ReportsStatusCards
              from={from}
              to={to}
              income={summary?.income ?? "0.00"}
              expense={summary?.expense ?? "0.00"}
              balance={summary?.balance ?? "0.00"}
            />
          )}
        </div>
      ) : null}
    </div>
  )
}
