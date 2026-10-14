"use client"

import type { KeyboardEvent } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowDownLeft01Icon,
  ArrowUpRight01Icon,
} from "@hugeicons/core-free-icons"

import type { TransactionType } from "@/lib/db/schema"
import { cn } from "@/lib/utils"

import { TRANSACTION_TYPE_LABEL } from "./transaction-labels"

const TYPES = ["INCOME", "EXPENSE"] as const

const TYPE_ICON = {
  INCOME: ArrowDownLeft01Icon,
  EXPENSE: ArrowUpRight01Icon,
} as const

type TransactionTypeToggleProps = {
  value: TransactionType
  onChange: (value: TransactionType) => void
  disabled?: boolean
  invalid?: boolean
}

function TypeLabel({ type }: { type: TransactionType }) {
  const Icon = TYPE_ICON[type]

  return (
    <>
      <HugeiconsIcon
        icon={Icon}
        strokeWidth={2}
        data-icon="inline-start"
        className="size-3.5"
      />
      {TRANSACTION_TYPE_LABEL[type]}
    </>
  )
}

export function TransactionTypeToggle({
  value,
  onChange,
  disabled = false,
  invalid = false,
}: TransactionTypeToggleProps) {
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return

    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault()
      onChange(value === "INCOME" ? "EXPENSE" : "INCOME")
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label="Tipo da transação"
      aria-disabled={disabled || undefined}
      aria-invalid={invalid || undefined}
      onKeyDown={onKeyDown}
      className={cn(
        "relative isolate grid h-8 grid-cols-2 overflow-hidden rounded-md border border-input shadow-xs",
        invalid && "border-destructive ring-3 ring-destructive/20",
        disabled && "pointer-events-none opacity-50"
      )}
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
        <span className="flex items-center justify-center gap-1 bg-muted text-sm font-medium text-foreground">
          <TypeLabel type="INCOME" />
        </span>
        <span className="flex items-center justify-center gap-1 bg-destructive/10 text-sm font-medium text-destructive">
          <TypeLabel type="EXPENSE" />
        </span>
      </div>

      {TYPES.map((type) => {
        const selected = value === type

        return (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            disabled={disabled}
            className={cn(
              "relative z-10 inline-flex items-center justify-center gap-1 px-2.5 text-sm font-medium outline-none",
              "transition-colors duration-150 ease-out",
              "focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
              "motion-reduce:transition-none",
              selected
                ? "text-transparent"
                : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => onChange(type)}
          >
            <TypeLabel type={type} />
          </button>
        )
      })}
    </div>
  )
}
