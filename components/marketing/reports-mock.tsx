"use client"

import { useEffect, useRef } from "react"
import { animate, motion, useInView, useReducedMotion } from "motion/react"

import type { EventTone } from "@/lib/calendar/types"
import { formatBRL } from "@/lib/formatters"
import { cn } from "@/lib/utils"

import { MockSurface } from "./mock"
import { easeOutStrong } from "./motion"

/** October 2026 opens on a Thursday; the grid starts on Monday. */
const LEAD_DAYS = 3
const DAYS_IN_MONTH = 31
const WEEKDAYS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"]

const PRICES = [180, 150, 220, 120, 180, 250]
const TONES: EventTone[] = ["rose", "session", "sage", "meeting", "internal"]

type Day = {
  day: number
  sessions: { amount: number; tone: EventTone }[]
  expense?: number
}

/**
 * A believable month: two or three appointments on weekdays, one on some
 * Saturdays, Sundays off, and the three bills that land on fixed dates.
 */
const MONTH: Day[] = Array.from({ length: DAYS_IN_MONTH }, (_, index) => {
  const day = index + 1
  const weekday = (LEAD_DAYS + index) % 7
  const count =
    weekday === 6 ? 0 : weekday === 5 ? (day % 2 === 0 ? 1 : 0) : 1 + (day % 3)
  const sessions = Array.from({ length: count }, (_, slot) => ({
    amount: PRICES[(day + slot * 2) % PRICES.length]!,
    tone: TONES[(day + slot) % TONES.length]!,
  }))
  const expense = { 5: 1800, 12: 215, 20: 100 }[day]

  return { day, sessions, expense }
})

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0)
}

const dayIncome = MONTH.map((day) =>
  sum(day.sessions.map((session) => session.amount))
)

/** Running totals, so the counters step with the days instead of gliding. */
const cumulative = (values: number[]) =>
  values.reduce<number[]>(
    (running, value, index) => [...running, (running[index - 1] ?? 0) + value],
    []
  )

const INCOME_BY_DAY = cumulative(dayIncome)
const EXPENSE_BY_DAY = cumulative(MONTH.map((day) => day.expense ?? 0))
const INCOME = INCOME_BY_DAY[DAYS_IN_MONTH - 1]!
const EXPENSE = EXPENSE_BY_DAY[DAYS_IN_MONTH - 1]!

const CATEGORIES = [
  { label: "Atendimentos", share: 71, className: "bg-foreground" },
  { label: "Pacotes", share: 21, className: "bg-foreground/55" },
  { label: "Produtos", share: 8, className: "bg-foreground/25" },
]

/** Seconds: when the first day lights, and the gap between days. */
const SWEEP_START = 0.4
const SWEEP_STEP = 0.07
const SWEEP_END = SWEEP_START + DAYS_IN_MONTH * SWEEP_STEP

function lightAt(index: number) {
  return SWEEP_START + index * SWEEP_STEP
}

/**
 * The month closing itself. Days light up one after another, each paid
 * appointment lets its amount rise off the calendar, and the counters beside
 * it step up with every day until the result settles at the bottom.
 */
export function ReportsMock({ className }: { className?: string }) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const active = useInView(ref, { once: true, amount: 0.3 })
  const show = active || Boolean(reduce)
  const incomeRef = useRef<HTMLSpanElement>(null)
  const expenseRef = useRef<HTMLSpanElement>(null)
  const resultRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const income = incomeRef.current
    const expense = expenseRef.current
    const result = resultRef.current

    if (!active || reduce || !income || !expense || !result) {
      return
    }

    // One clock for the whole sweep; the text is written straight into the
    // nodes, since a React render per frame is the wrong tool here.
    const sweep = animate(0, DAYS_IN_MONTH, {
      duration: DAYS_IN_MONTH * SWEEP_STEP,
      delay: SWEEP_START,
      ease: "linear",
      onUpdate: (latest) => {
        const index = Math.min(DAYS_IN_MONTH - 1, Math.floor(latest))
        income.textContent = formatBRL(INCOME_BY_DAY[index]!)
        expense.textContent = formatBRL(EXPENSE_BY_DAY[index]!)
      },
    })
    const settle = animate(0, INCOME - EXPENSE, {
      duration: 0.9,
      delay: SWEEP_END + 0.2,
      ease: easeOutStrong,
      onUpdate: (latest) => {
        result.textContent = formatBRL(latest)
      },
    })

    return () => {
      sweep.stop()
      settle.stop()
    }
  }, [active, reduce])

  const start = reduce ? 1 : 0

  return (
    <div
      ref={ref}
      className={cn(
        "grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6",
        className
      )}
    >
      <MockSurface className="flex flex-col p-4 sm:p-5 lg:col-span-7">
        <div className="flex items-baseline justify-between">
          <span className="text-base font-semibold tracking-tight">
            Outubro
          </span>
          <span className="text-xs text-muted-foreground">
            Relatórios · mês
          </span>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1 sm:gap-1.5">
          {WEEKDAYS.map((weekday) => (
            <span
              key={weekday}
              className="pb-1 text-center text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase"
            >
              {weekday}
            </span>
          ))}
          {Array.from({ length: LEAD_DAYS }, (_, index) => (
            <span key={`lead-${index}`} />
          ))}
          {MONTH.map((day, index) => (
            <DayCell
              key={day.day}
              day={day}
              income={dayIncome[index]!}
              index={index}
              show={show}
            />
          ))}
        </div>
      </MockSurface>

      <MockSurface className="flex flex-col justify-between gap-6 p-5 sm:p-6 lg:col-span-5">
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Receita</span>
          <span
            ref={incomeRef}
            className="text-4xl font-semibold tracking-[-0.03em] tabular-nums sm:text-5xl"
          >
            {formatBRL(start * INCOME)}
          </span>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Despesas</span>
          <span
            ref={expenseRef}
            className="text-xl font-semibold tracking-tight text-muted-foreground tabular-nums"
          >
            {formatBRL(start * EXPENSE)}
          </span>
        </div>

        <div className="flex flex-col gap-4">
          <motion.span
            className="h-px origin-left bg-foreground/80"
            initial={reduce ? false : { transform: "scaleX(0)" }}
            animate={show ? { transform: "scaleX(1)" } : undefined}
            transition={{
              duration: 0.6,
              ease: easeOutStrong,
              delay: SWEEP_END,
            }}
          />
          <motion.div
            className="flex flex-col gap-1"
            initial={
              reduce ? false : { opacity: 0, transform: "translateY(8px)" }
            }
            animate={
              show ? { opacity: 1, transform: "translateY(0px)" } : undefined
            }
            transition={{
              duration: 0.5,
              ease: easeOutStrong,
              delay: SWEEP_END + 0.15,
            }}
          >
            <span className="text-xs text-muted-foreground">
              Resultado do mês
            </span>
            <span
              ref={resultRef}
              className="text-3xl font-semibold tracking-[-0.03em] tabular-nums sm:text-4xl"
            >
              {formatBRL(start * (INCOME - EXPENSE))}
            </span>
          </motion.div>

          <div className="flex flex-col gap-2">
            <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full">
              {CATEGORIES.map((category, index) => (
                <motion.span
                  key={category.label}
                  className={cn("h-full origin-left", category.className)}
                  style={{ width: `${category.share}%` }}
                  initial={reduce ? false : { transform: "scaleX(0)" }}
                  animate={show ? { transform: "scaleX(1)" } : undefined}
                  transition={{
                    duration: 0.5,
                    ease: easeOutStrong,
                    delay: SWEEP_END + 0.6 + index * 0.12,
                  }}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
              {CATEGORIES.map((category) => (
                <span
                  key={category.label}
                  className="flex items-center gap-1.5"
                >
                  <span
                    className={cn("size-1.5 rounded-full", category.className)}
                  />
                  {category.label} {category.share}%
                </span>
              ))}
            </div>
          </div>
        </div>
      </MockSurface>
    </div>
  )
}

type DayCellProps = {
  day: Day
  income: number
  index: number
  show: boolean
}

function DayCell({ day, income, index, show }: DayCellProps) {
  const reduce = useReducedMotion()
  const delay = lightAt(index)
  const busy = day.sessions.length > 0
  // Every other working day lets its amount rise, so the calendar breathes
  // instead of boiling.
  const floats = busy && index % 2 === 0

  return (
    <div className="relative isolate flex h-12 flex-col justify-between rounded-md p-1 sm:h-16 sm:p-1.5">
      {busy ? (
        <motion.span
          className="absolute inset-0 -z-10 rounded-md bg-muted"
          initial={reduce ? false : { opacity: 0 }}
          animate={show ? { opacity: 1 } : undefined}
          transition={{ duration: 0.3, delay }}
        />
      ) : null}
      <motion.span
        className="font-mono text-[10px] leading-none tabular-nums"
        initial={reduce ? false : { opacity: 0.35 }}
        animate={show ? { opacity: busy ? 1 : 0.45 } : undefined}
        transition={{ duration: 0.3, delay }}
      >
        {day.day}
      </motion.span>

      <span className="flex flex-col gap-0.5">
        {day.sessions.map((session, slot) => (
          <motion.span
            key={slot}
            data-event-tone={session.tone}
            className="h-1 origin-left rounded-full bg-(--event-accent) sm:h-1.5"
            initial={reduce ? false : { transform: "scaleX(0)" }}
            animate={show ? { transform: "scaleX(1)" } : undefined}
            transition={{
              duration: 0.35,
              ease: easeOutStrong,
              delay: delay + slot * 0.04,
            }}
          />
        ))}
      </span>

      {day.expense ? (
        <motion.span
          className="absolute top-1 right-1 size-1.5 rounded-full bg-destructive/70"
          initial={reduce ? false : { opacity: 0, transform: "scale(0.6)" }}
          animate={show ? { opacity: 1, transform: "scale(1)" } : undefined}
          transition={{ duration: 0.3, ease: easeOutStrong, delay }}
        />
      ) : null}

      {floats && show && !reduce ? (
        <motion.span
          className="pointer-events-none absolute inset-x-0 top-0 z-10 text-center font-mono text-[10px] font-medium whitespace-nowrap tabular-nums"
          initial={{ opacity: 0, transform: "translateY(4px)" }}
          animate={{
            opacity: [0, 1, 1, 0],
            transform: [
              "translateY(4px)",
              "translateY(-8px)",
              "translateY(-14px)",
              "translateY(-22px)",
            ],
          }}
          transition={{
            duration: 1.1,
            times: [0, 0.25, 0.7, 1],
            ease: easeOutStrong,
            delay,
          }}
        >
          +{income}
        </motion.span>
      ) : null}
    </div>
  )
}
