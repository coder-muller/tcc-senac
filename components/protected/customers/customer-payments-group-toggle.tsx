"use client"

import { useRef, type KeyboardEvent } from "react"

import {
  customerPaymentGroupLabels,
  customerPaymentGroupShortLabels,
  customerPaymentGroups,
  type CustomerPaymentGroup,
} from "@/lib/payments"
import { cn } from "@/lib/utils"

type CustomerPaymentsGroupToggleProps = {
  value: CustomerPaymentGroup
  onChange: (value: CustomerPaymentGroup) => void
}

function neighbour(current: CustomerPaymentGroup, direction: 1 | -1) {
  const index = customerPaymentGroups.indexOf(current)
  const next =
    (index + direction + customerPaymentGroups.length) %
    customerPaymentGroups.length

  return customerPaymentGroups[next] ?? current
}

export function CustomerPaymentsGroupToggle({
  value,
  onChange,
}: CustomerPaymentsGroupToggleProps) {
  const groupRef = useRef<HTMLDivElement>(null)

  function activate(next: CustomerPaymentGroup) {
    if (next !== value) {
      onChange(next)
    }

    groupRef.current
      ?.querySelector<HTMLButtonElement>(`[data-group="${next}"]`)
      ?.focus()
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    let next: CustomerPaymentGroup | undefined

    if (event.key === "ArrowRight") {
      next = neighbour(value, 1)
    } else if (event.key === "ArrowLeft") {
      next = neighbour(value, -1)
    } else if (event.key === "Home") {
      next = customerPaymentGroups[0]
    } else if (event.key === "End") {
      next = customerPaymentGroups[customerPaymentGroups.length - 1]
    } else {
      return
    }

    if (!next || next === value) return

    event.preventDefault()
    activate(next)
  }

  return (
    <div
      ref={groupRef}
      role="radiogroup"
      aria-label="Agrupamento dos pagamentos"
      onKeyDown={onKeyDown}
      className="flex shrink-0 items-center gap-4"
    >
      {customerPaymentGroups.map((group) => {
        const selected = value === group

        return (
          <button
            key={group}
            type="button"
            role="radio"
            data-group={group}
            aria-checked={selected}
            aria-label={customerPaymentGroupLabels[group]}
            tabIndex={selected ? 0 : -1}
            className={cn(
              "border-b pb-1 text-sm outline-none",
              "transition-colors duration-150 ease-out motion-reduce:transition-none",
              "focus-visible:text-foreground",
              selected
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
            onClick={() => activate(group)}
          >
            <span className="sm:hidden">
              {customerPaymentGroupShortLabels[group]}
            </span>
            <span className="hidden sm:inline">
              {customerPaymentGroupLabels[group]}
            </span>
          </button>
        )
      })}
    </div>
  )
}
