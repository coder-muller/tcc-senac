import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import { formatBRL } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import type { TransactionMonthSummary } from "@/server/transactions/transaction-schema"

import { FinancesSummarySkeleton } from "./loading-state"

function formatMonthTitle(month: string) {
  const [year, monthNumber] = month.split("-").map(Number)
  const parsed = new Date(year, monthNumber - 1, 1)
  const label = format(parsed, "MMMM yyyy", { locale: ptBR })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

function isNegativeAmount(value: string) {
  return value.startsWith("-")
}

type FinancesMonthSummaryProps = {
  month: string
  summary: TransactionMonthSummary | undefined
  isLoading: boolean
}

export function FinancesMonthSummary({
  month,
  summary,
  isLoading,
}: FinancesMonthSummaryProps) {
  if (isLoading && !summary) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">
          {formatMonthTitle(month)}
        </p>
        <FinancesSummarySkeleton />
      </div>
    )
  }

  const income = summary?.income ?? "0.00"
  const expense = summary?.expense ?? "0.00"
  const balance = summary?.balance ?? "0.00"

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{formatMonthTitle(month)}</p>
      <div className="grid grid-cols-3 gap-4 md:gap-8">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-xs text-muted-foreground">Receitas</p>
          <p className="truncate font-heading text-lg font-semibold tracking-tight tabular-nums md:text-xl">
            {formatBRL(income)}
          </p>
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-xs text-muted-foreground">Despesas</p>
          <p className="truncate font-heading text-lg font-semibold tracking-tight tabular-nums md:text-xl">
            {formatBRL(expense)}
          </p>
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-xs text-muted-foreground">Saldo</p>
          <p
            className={cn(
              "truncate font-heading text-lg font-semibold tracking-tight tabular-nums md:text-xl",
              isNegativeAmount(balance) && "text-muted-foreground"
            )}
          >
            {formatBRL(balance)}
          </p>
        </div>
      </div>
    </div>
  )
}
