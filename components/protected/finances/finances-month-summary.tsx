import { type DateOnlyRange, formatPeriodLabel } from "@/lib/finances/period"
import type { TransactionType } from "@/lib/db/schema"
import { formatBRL } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import { PeriodControl } from "@/components/protected/period-control"
import { Separator } from "@/components/ui/separator"
import type { TransactionMonthSummary } from "@/server/transactions/transaction-schema"

import {
  FinancesSummaryBalanceSkeleton,
  FinancesSummaryStatsSkeleton,
} from "./loading-state"
import { TransactionTypeIcon } from "./transaction-type-icon"

function isNegativeAmount(value: string) {
  return value.startsWith("-")
}

function SummaryStat({
  type,
  label,
  amount,
}: {
  type: TransactionType
  label: string
  amount: string
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="flex min-w-0 items-center gap-2">
        <TransactionTypeIcon type={type} />
        <span
          className={cn(
            "truncate font-heading text-base font-medium tracking-tight tabular-nums md:text-lg",
            type === "EXPENSE" && "text-destructive"
          )}
        >
          {formatBRL(amount)}
        </span>
      </dd>
    </div>
  )
}

type FinancesMonthSummaryProps = {
  from: string
  to: string
  onPeriodChange: (range: DateOnlyRange) => void
  summary: TransactionMonthSummary | undefined
  isLoading: boolean
}

export function FinancesMonthSummary({
  from,
  to,
  onPeriodChange,
  summary,
  isLoading,
}: FinancesMonthSummaryProps) {
  const periodLabel = formatPeriodLabel({ from, to })
  const income = summary?.income ?? "0.00"
  const expense = summary?.expense ?? "0.00"
  const balance = summary?.balance ?? "0.00"

  return (
    <section aria-label={`Resumo de ${periodLabel}`}>
      <div className="flex flex-col gap-1">
        <PeriodControl
          from={from}
          to={to}
          onChange={onPeriodChange}
          className="-ml-2 self-start"
        />
        {isLoading && !summary ? (
          <FinancesSummaryBalanceSkeleton />
        ) : (
          <p
            className={cn(
              "font-heading text-2xl font-semibold tracking-tight text-pretty tabular-nums md:text-3xl",
              isNegativeAmount(balance) && "text-destructive"
            )}
          >
            {formatBRL(balance)}
          </p>
        )}
      </div>
      {isLoading && !summary ? (
        <FinancesSummaryStatsSkeleton />
      ) : (
        <>
          <Separator className="my-4" />
          <dl className="grid grid-cols-2 gap-4">
            <SummaryStat type="INCOME" label="Receitas" amount={income} />
            <SummaryStat type="EXPENSE" label="Despesas" amount={expense} />
          </dl>
        </>
      )}
    </section>
  )
}
