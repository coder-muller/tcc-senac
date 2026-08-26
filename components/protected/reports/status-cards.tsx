import { formatPeriodLabel } from "@/lib/finances/period"
import { cn } from "@/lib/utils"

import { AnimatedAmount } from "./animated-amount"

function isNegativeAmount(value: string) {
  return value.startsWith("-") && value !== "-0.00"
}

type StatusCardProps = {
  label: string
  amount: string
  tone?: "default" | "negative"
}

function StatusCard({ label, amount, tone = "default" }: StatusCardProps) {
  return (
    <div className="flex min-w-0 flex-col gap-2 px-5 py-4 md:px-6 md:py-5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "truncate font-heading text-2xl font-semibold tracking-tight tabular-nums",
          tone === "negative" && "text-destructive"
        )}
      >
        <AnimatedAmount value={amount} />
      </dd>
    </div>
  )
}

type ReportsStatusCardsProps = {
  from: string
  to: string
  income: string
  expense: string
  balance: string
}

export function ReportsStatusCards({
  from,
  to,
  income,
  expense,
  balance,
}: ReportsStatusCardsProps) {
  const periodLabel = formatPeriodLabel({ from, to })

  return (
    <section aria-label={`Indicadores de ${periodLabel}`}>
      <dl className="grid w-full grid-cols-1 divide-y divide-border overflow-hidden rounded-xl border md:grid-cols-3 md:divide-x md:divide-y-0">
        <StatusCard label="Receita" amount={income} />
        <StatusCard label="Despesas" amount={expense} />
        <StatusCard
          label="Resultado"
          amount={balance}
          tone={isNegativeAmount(balance) ? "negative" : "default"}
        />
      </dl>
    </section>
  )
}
