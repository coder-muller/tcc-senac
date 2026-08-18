import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import type { TransactionType } from "@/lib/db/schema"
import { formatBRL } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import { Separator } from "@/components/ui/separator"
import type { TransactionMonthSummary } from "@/server/transactions/transaction-schema"

import { FinancesSummarySkeleton } from "./loading-state"
import { TransactionTypeIcon } from "./transaction-type-icon"

function formatMonthTitle(month: string) {
  const [year, monthNumber] = month.split("-").map(Number)
  const parsed = new Date(year, monthNumber - 1, 1)
  const label = format(parsed, "MMMM yyyy", { locale: ptBR })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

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
        <SummaryStat type="INCOME" label="Receitas" amount={income} />
        <SummaryStat type="EXPENSE" label="Despesas" amount={expense} />
      </dl>
    </section>
  )
}
