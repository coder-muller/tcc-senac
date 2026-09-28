"use client"

import { useEffect, useRef } from "react"
import { animate, motion, useInView, useReducedMotion } from "motion/react"
import { CalendarIcon, ChevronDownIcon } from "lucide-react"

import { formatBRL } from "@/lib/formatters"
import { cn } from "@/lib/utils"

import { MockSurface } from "./mock"
import { easeOutStrong, landTransition } from "./motion"

const INCOME = 8640
const EXPENSE = 2115

/** Six months, receitas and despesas, as a share of the tallest bar. */
const MONTHS = [
  { label: "mai", income: 52, expense: 22 },
  { label: "jun", income: 61, expense: 19 },
  { label: "jul", income: 58, expense: 27 },
  { label: "ago", income: 74, expense: 21 },
  { label: "set", income: 69, expense: 24 },
  { label: "out", income: 88, expense: 25 },
]

const CATEGORIES = [
  { label: "Atendimentos", amount: 6120, share: 71 },
  { label: "Pacotes", amount: 1800, share: 21 },
  { label: "Produtos", amount: 720, share: 8 },
]

type AmountProps = {
  value: number
  active: boolean
  delay?: number
  className?: string
}

/**
 * Counts up to its value the first time the figure is on screen. The text is
 * written straight into the node: a React render per frame would be the
 * wrong tool for something that changes sixty times a second.
 */
function Amount({ value, active, delay = 0, className }: AmountProps) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const node = ref.current

    if (!node || !active || reduce) {
      return
    }

    const controls = animate(0, value, {
      duration: 1.1,
      delay,
      ease: easeOutStrong,
      onUpdate: (latest) => {
        node.textContent = formatBRL(latest)
      },
    })

    return () => controls.stop()
  }, [active, delay, reduce, value])

  return (
    <span ref={ref} className={className}>
      {formatBRL(value)}
    </span>
  )
}

export function ReportsMock({ className }: { className?: string }) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  // Same threshold as the Reveal around it, so the count starts under the
  // fade-in instead of showing its final figure first.
  const active = useInView(ref, { once: true, amount: 0.15 })
  const show = active || Boolean(reduce)

  return (
    <MockSurface ref={ref} className={cn("flex flex-col", className)}>
      <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
        <span className="inline-flex h-7 items-center gap-1.5 rounded-md border bg-background px-2.5 text-xs font-medium shadow-xs">
          <CalendarIcon className="size-3.5 text-muted-foreground" />
          Este mês
          <ChevronDownIcon className="size-3 text-muted-foreground" />
        </span>
        <span className="text-xs text-muted-foreground">1 a 31 de out</span>
        <span className="ml-auto flex items-center gap-0.5 rounded-md bg-muted p-0.5">
          {["Dia", "Mês", "Tri", "Ano"].map((group) => (
            <span
              key={group}
              className={cn(
                "rounded-[5px] px-2 py-0.5 text-[11px] font-medium",
                group === "Mês"
                  ? "bg-background text-foreground shadow-xs ring-1 ring-border"
                  : "text-muted-foreground"
              )}
            >
              {group}
            </span>
          ))}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-12 lg:gap-6">
        <div className="grid grid-cols-3 gap-3 lg:col-span-12">
          {[
            { label: "Receita", value: INCOME },
            { label: "Despesas", value: EXPENSE },
            { label: "Resultado", value: INCOME - EXPENSE },
          ].map((card, index) => (
            <div
              key={card.label}
              className="flex flex-col gap-1 rounded-xl border bg-background px-3 py-3 sm:px-4"
            >
              <span className="text-xs text-muted-foreground">
                {card.label}
              </span>
              <Amount
                value={card.value}
                active={show}
                delay={index * 0.12}
                className="truncate font-heading text-base font-semibold tracking-tight tabular-nums sm:text-xl lg:text-2xl"
              />
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 lg:col-span-8">
          <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-xs bg-chart-1" />
              Receitas
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-xs bg-chart-2" />
              Despesas
            </span>
          </div>
          <div className="flex h-40 items-end gap-3 border-b border-border/80 sm:gap-5">
            {MONTHS.map((month, index) => (
              <div
                key={month.label}
                className="flex h-full flex-1 flex-col justify-end gap-1"
              >
                <div className="flex h-full items-end justify-center gap-1">
                  {[
                    { share: month.income, tone: "bg-chart-1" },
                    { share: month.expense, tone: "bg-chart-2" },
                  ].map((bar) => (
                    <motion.span
                      key={bar.tone}
                      className={cn(
                        "w-full max-w-5 origin-bottom rounded-t-xs",
                        bar.tone
                      )}
                      style={{ height: `${bar.share}%` }}
                      initial={reduce ? false : { transform: "scaleY(0)" }}
                      animate={show ? { transform: "scaleY(1)" } : undefined}
                      transition={{
                        ...landTransition,
                        duration: 0.6,
                        delay: 0.15 + index * 0.07,
                      }}
                    />
                  ))}
                </div>
                <span className="text-center font-mono text-[10px] text-muted-foreground">
                  {month.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:col-span-4">
          <span className="text-[11px] text-muted-foreground">
            Receitas por categoria
          </span>
          <ul className="flex flex-col gap-3">
            {CATEGORIES.map((category, index) => (
              <li key={category.label} className="flex flex-col gap-1.5">
                <span className="flex items-center justify-between gap-3 text-xs">
                  <span className="font-medium">{category.label}</span>
                  <Amount
                    value={category.amount}
                    active={show}
                    delay={0.3 + index * 0.1}
                    className="font-mono text-muted-foreground tabular-nums"
                  />
                </span>
                <motion.span
                  className="h-1 origin-left rounded-full bg-chart-1"
                  style={{ width: `${category.share}%` }}
                  initial={reduce ? false : { transform: "scaleX(0)" }}
                  animate={show ? { transform: "scaleX(1)" } : undefined}
                  transition={{
                    ...landTransition,
                    duration: 0.7,
                    delay: 0.35 + index * 0.1,
                  }}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </MockSurface>
  )
}
