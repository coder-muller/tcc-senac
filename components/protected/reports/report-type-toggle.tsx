"use client"

import type { KeyboardEvent } from "react"

import type { TransactionType } from "@/lib/db/schema"
import { cn } from "@/lib/utils"

const TYPES = ["EXPENSE", "INCOME"] as const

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
    } else if (event.key === "Home") {
      event.preventDefault()
      onChange("EXPENSE")
    } else if (event.key === "End") {
      event.preventDefault()
      onChange("INCOME")
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label="Natureza do gráfico"
      onKeyDown={onKeyDown}
      className="flex items-center gap-4"
    >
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
              "border-b pb-1 text-sm outline-none",
              "transition-colors duration-150 ease-out motion-reduce:transition-none",
              "focus-visible:text-foreground",
              selected
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
            onClick={() => onChange(type)}
          >
            {TYPE_LABEL[type]}
          </button>
        )
      })}
    </div>
  )
}
