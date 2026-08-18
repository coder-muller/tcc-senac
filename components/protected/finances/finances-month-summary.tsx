import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import { formatBRL } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import { Separator } from "@/components/ui/separator"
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
    return <FinancesSummarySkeleton monthLabel={formatMonthTitle(month)} />
  }

  const income = summary?.income ?? "0.00"
  const expense = summary?.expense ?? "0.00"
  const balance = summary?.balance ?? "0.00"

  return (
    <section aria-label={`Resumo de ${formatMonthTitle(month)}`}>
      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">
          {formatMonthTitle(month)}
        </p>
        <p
          className={cn(
            "font-heading text-2xl font-semibold tracking-tight text-pretty tabular-nums md:text-3xl",
            isNegativeAmount(balance) && "text-destructive"
          )}
        >
          {formatBRL(balance)}
        </p>
      </div>
      <Separator className="my-4" />
      <dl className="grid grid-cols-2 gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <dt className="text-xs text-muted-foreground">Receitas</dt>
          <dd className="truncate font-heading text-base font-medium tracking-tight tabular-nums md:text-lg">
            {formatBRL(income)}
          </dd>
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <dt className="text-xs text-muted-foreground">Despesas</dt>
          <dd className="truncate font-heading text-base font-medium tracking-tight tabular-nums md:text-lg">
            {formatBRL(expense)}
          </dd>
        </div>
      </dl>
    </section>
  )
}
