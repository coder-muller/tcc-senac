"use client"

import type { KeyboardEvent } from "react"

import type { TransactionType } from "@/lib/db/schema"
import { cn } from "@/lib/utils"

const TYPES = ["INCOME", "EXPENSE"] as const

const TYPE_LABEL: Record<TransactionType, string> = {
  INCOME: "Receitas",
  EXPENSE: "Despesas",
}

type ReportTypeToggleProps = {
  value: TransactionType
  onChange: (value: TransactionType) => void
}

export function ReportTypeToggle({ value, onChange }: ReportTypeToggleProps) {
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault()
      onChange(value === "INCOME" ? "EXPENSE" : "INCOME")
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label="Natureza do gráfico"
      onKeyDown={onKeyDown}
      className="relative isolate grid h-8 w-full grid-cols-2 overflow-hidden rounded-md border border-input shadow-xs sm:w-auto"
    >
      <div
        aria-hidden
        data-type={value}
        className={cn(
          "pointer-events-none absolute inset-0 z-0 grid grid-cols-2",
          "transition-[clip-path] duration-200 ease-in-out-strong",
          "motion-reduce:transition-none",
          "data-[type=INCOME]:[clip-path:inset(0_50%_0_0)]",
          "data-[type=EXPENSE]:[clip-path:inset(0_0_0_50%)]"
        )}
      >
        {TYPES.map((type) => (
          <span
            key={type}
            className="flex items-center justify-center bg-muted px-2.5 text-sm font-medium text-foreground sm:px-3"
          >
            {TYPE_LABEL[type]}
          </span>
        ))}
      </div>

      {TYPES.map((type) => {
        const selected = value === type

        return (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={TYPE_LABEL[type]}
            tabIndex={selected ? 0 : -1}
            className={cn(
              "relative z-10 flex h-full w-full items-center justify-center px-2.5 text-sm font-medium outline-none sm:px-3",
              "transition-colors duration-150 ease-out",
              "focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
              "motion-reduce:transition-none",
              "active:scale-[0.98]",
              selected
                ? "text-transparent"
                : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => onChange(type)}
          >
            <span aria-hidden="true">{TYPE_LABEL[type]}</span>
          </button>
        )
      })}
    </div>
  )
}
