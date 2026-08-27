import { formatPeriodLabel } from "@/lib/finances/period"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"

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
    <Card className="shadow-none">
      <CardContent className="gap-1">
        <dt className="text-sm text-muted-foreground">{label}</dt>
        <dd
          className={cn(
            "truncate font-heading text-3xl font-semibold tracking-tight tabular-nums",
            tone === "negative" && "text-destructive"
          )}
        >
          <AnimatedAmount value={amount} />
        </dd>
      </CardContent>
    </Card>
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
      <dl className="grid w-full grid-cols-1 gap-4 md:grid-cols-3">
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
