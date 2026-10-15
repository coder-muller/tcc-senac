import type { CSSProperties } from "react"

import { formatPeriodLabel } from "@/lib/finances/period"
import { canonicalAmountToCents, formatBRL } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"

import { AnimatedAmount } from "./animated-amount"

const RISE_STAGGER_MS = 80

function rise(step: number): CSSProperties {
  return { animationDelay: `${step * RISE_STAGGER_MS}ms` }
}

const percentFormatter = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 0,
})

/** Where the expense slice ends and how far the beam runs, in percent of the
 *  larger of the two totals, so an overspent period still fits the track. */
function beamParts(incomeCents: number, expenseCents: number) {
  const scale = Math.max(incomeCents, expenseCents)

  if (scale <= 0) {
    return { spent: 0, income: 0 }
  }

  return {
    spent: (Math.min(incomeCents, expenseCents) / scale) * 100,
    income: (incomeCents / scale) * 100,
  }
}

function summarySentence(incomeCents: number, expenseCents: number) {
  if (incomeCents <= 0 && expenseCents <= 0) {
    return "Nenhuma movimentação no período."
  }

  if (incomeCents <= 0) {
    return "Nenhuma receita no período, só despesas."
  }

  if (expenseCents > incomeCents) {
    return `As despesas passaram a receita em ${formatBRL((expenseCents - incomeCents) / 100)}.`
  }

  const perHundred = Math.round((expenseCents / incomeCents) * 100)

  return `De cada R$ 100 recebidos, R$ ${perHundred} foram para despesas.`
}

/** A clip that shows only `[start, end]` of a full-width layer. Clip-path
 *  animates on the compositor, so a new period glides the edges instead of
 *  relaying the beam out. The 2px inset leaves the surface gap between fills. */
function segmentClip(start: number, end: number, gapStart: boolean) {
  const left = gapStart ? `calc(${start}% + 2px)` : `${start}%`

  return `inset(0 ${100 - end}% 0 ${left} round 9999px)`
}

const segmentClass =
  "absolute inset-0 transition-[clip-path] duration-500 ease-in-out-strong motion-reduce:transition-none"

type BalanceBeamProps = {
  incomeCents: number
  expenseCents: number
}

function BalanceBeam({ incomeCents, expenseCents }: BalanceBeamProps) {
  const { spent, income } = beamParts(incomeCents, expenseCents)
  const overspent = expenseCents > incomeCents
  const leftover = !overspent && income > spent

  return (
    <div
      aria-hidden
      style={{ animationDelay: "240ms" }}
      className="relative h-2.5 animate-bar-draw rounded-full bg-muted motion-reduce:animate-quiet-fade"
    >
      <div
        className={segmentClass}
        style={{
          clipPath: segmentClip(0, spent, false),
          backgroundColor: "var(--chart-2)",
        }}
      />
      <div
        className={segmentClass}
        style={{
          clipPath: segmentClip(spent, leftover ? income : spent, true),
          backgroundColor: "var(--chart-1)",
        }}
      />
      <div
        className={segmentClass}
        style={{
          clipPath: segmentClip(spent, overspent ? 100 : spent, spent > 0),
          backgroundImage:
            "repeating-linear-gradient(135deg, var(--destructive) 0 3px, transparent 3px 6px)",
        }}
      />
    </div>
  )
}

function LegendItem({
  color,
  label,
  amount,
  share,
  striped,
}: {
  color: string
  label: string
  amount: number
  share: string | null
  striped?: boolean
}) {
  return (
    <div className="flex min-w-0 items-center gap-2 text-sm">
      <span
        aria-hidden
        className="size-2 shrink-0 rounded-full"
        style={
          striped
            ? {
                backgroundImage: `repeating-linear-gradient(135deg, ${color} 0 2px, transparent 2px 3px)`,
                boxShadow: `inset 0 0 0 1px ${color}`,
              }
            : { backgroundColor: color }
        }
      />
      <span className="text-muted-foreground">{label}</span>
      <span className="truncate font-medium tabular-nums">
        {formatBRL(amount)}
      </span>
      {share ? (
        <span className="text-muted-foreground tabular-nums">{share}</span>
      ) : null}
    </div>
  )
}

function SideFigure({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 sm:items-end">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="truncate font-heading text-lg font-semibold tracking-tight tabular-nums">
        {value}
      </dd>
    </div>
  )
}

type ReportsBalanceSummaryProps = {
  from: string
  to: string
  income: string
  expense: string
  balance: string
}

export function ReportsBalanceSummary({
  from,
  to,
  income,
  expense,
  balance,
}: ReportsBalanceSummaryProps) {
  const periodLabel = formatPeriodLabel({ from, to })
  const incomeCents = canonicalAmountToCents(income)
  const expenseCents = canonicalAmountToCents(expense)
  const balanceCents = canonicalAmountToCents(balance)
  const overspent = expenseCents > incomeCents
  const margin =
    incomeCents > 0 ? percentFormatter.format(balanceCents / incomeCents) : "—"
  const expenseShare =
    incomeCents > 0 && !overspent
      ? percentFormatter.format(expenseCents / incomeCents)
      : null
  const leftoverShare =
    incomeCents > 0 && !overspent
      ? percentFormatter.format(balanceCents / incomeCents)
      : null

  return (
    <section
      aria-label={`Resultado de ${periodLabel}`}
      className="flex flex-col gap-7 rounded-2xl border bg-card p-5 shadow-xs sm:p-7"
    >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-2">
          <p
            style={rise(0)}
            className="flex animate-rise items-center gap-2 text-sm motion-reduce:animate-quiet-fade"
          >
            <span className="font-medium">Resultado</span>
            <span className="truncate text-muted-foreground">
              {periodLabel}
            </span>
          </p>
          <p
            style={rise(1)}
            className={cn(
              "animate-rise truncate font-heading text-4xl font-semibold tracking-tight tabular-nums motion-reduce:animate-quiet-fade sm:text-5xl",
              balanceCents < 0 && "text-destructive"
            )}
          >
            <AnimatedAmount value={balance} />
          </p>
          <p
            style={rise(2)}
            className="animate-rise text-sm text-pretty text-muted-foreground motion-reduce:animate-quiet-fade"
          >
            {summarySentence(incomeCents, expenseCents)}
          </p>
        </div>

        <dl
          style={rise(2)}
          className="grid shrink-0 animate-rise grid-cols-2 gap-6 motion-reduce:animate-quiet-fade sm:grid-cols-1 sm:gap-3"
        >
          <SideFigure label="Receita" value={formatBRL(income)} />
          <SideFigure label="Margem" value={margin} />
        </dl>
      </div>

      <div className="flex flex-col gap-3">
        <BalanceBeam incomeCents={incomeCents} expenseCents={expenseCents} />
        <div
          style={rise(4)}
          className="flex animate-rise flex-wrap items-center justify-between gap-x-6 gap-y-2 motion-reduce:animate-quiet-fade"
        >
          <LegendItem
            color="var(--chart-2)"
            label="Despesas"
            amount={expenseCents / 100}
            share={expenseShare}
          />
          {overspent ? (
            <LegendItem
              color="var(--destructive)"
              label="Excedente"
              amount={(expenseCents - incomeCents) / 100}
              share={null}
              striped
            />
          ) : (
            <LegendItem
              color="var(--chart-1)"
              label="Sobra"
              amount={Math.max(balanceCents, 0) / 100}
              share={leftoverShare}
            />
          )}
        </div>
      </div>
    </section>
  )
}

export function ReportsBalanceSummarySkeleton() {
  return (
    <div className="flex flex-col gap-7 rounded-2xl border bg-card p-5 shadow-xs sm:p-7">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-1 sm:gap-3">
          <Skeleton className="h-11 w-28" />
          <Skeleton className="h-11 w-20 sm:justify-self-end" />
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-2.5 w-full rounded-full" />
        <div className="flex justify-between">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-4 w-36" />
        </div>
      </div>
    </div>
  )
}
