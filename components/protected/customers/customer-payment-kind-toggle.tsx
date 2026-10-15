"use client"

import type { KeyboardEvent } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Cash01Icon,
  Clock01Icon,
  Layers01Icon,
} from "@hugeicons/core-free-icons"

import { cn } from "@/lib/utils"
import type { CustomerPaymentKind } from "@/server/payments/customer-payment-schema"

const KINDS = ["paid", "pending", "installments"] as const

const KIND_ICON = {
  paid: Cash01Icon,
  pending: Clock01Icon,
  installments: Layers01Icon,
} as const

export const CUSTOMER_PAYMENT_KIND_LABEL: Record<CustomerPaymentKind, string> =
  {
    paid: "À vista",
    pending: "Em aberto",
    installments: "Parcelamento",
  }

/**
 * Sits where the transaction dialog puts its income/expense toggle, but a
 * payment on a customer is always money coming in: the three choices are how
 * it arrives, not which way it goes.
 */
const CLIP_PATH = {
  paid: "[clip-path:inset(0_66.6667%_0_0)]",
  pending: "[clip-path:inset(0_33.3333%_0_33.3333%)]",
  installments: "[clip-path:inset(0_0_0_66.6667%)]",
} as const

type CustomerPaymentKindToggleProps = {
  value: CustomerPaymentKind
  onChange: (value: CustomerPaymentKind) => void
  disabled?: boolean
  invalid?: boolean
}

function KindLabel({ kind }: { kind: CustomerPaymentKind }) {
  const Icon = KIND_ICON[kind]

  return (
    <>
      <HugeiconsIcon
        icon={Icon}
        strokeWidth={2}
        data-icon="inline-start"
        className="size-3.5"
      />
      {CUSTOMER_PAYMENT_KIND_LABEL[kind]}
    </>
  )
}

export function CustomerPaymentKindToggle({
  value,
  onChange,
  disabled = false,
  invalid = false,
}: CustomerPaymentKindToggleProps) {
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return

    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return

    event.preventDefault()

    const step = event.key === "ArrowRight" ? 1 : KINDS.length - 1
    const next = KINDS[(KINDS.indexOf(value) + step) % KINDS.length]

    if (next) onChange(next)
  }

  return (
    <div
      role="radiogroup"
      aria-label="Tipo do pagamento"
      aria-disabled={disabled || undefined}
      aria-invalid={invalid || undefined}
      onKeyDown={onKeyDown}
      className={cn(
        "relative isolate grid h-8 grid-cols-3 overflow-hidden rounded-md border border-input shadow-xs",
        invalid && "border-destructive ring-3 ring-destructive/20",
        disabled && "pointer-events-none opacity-50"
      )}
    >
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 z-0 grid grid-cols-3",
          "transition-[clip-path] duration-200 ease-in-out-strong",
          "motion-reduce:transition-none",
          CLIP_PATH[value]
        )}
      >
        {KINDS.map((kind) => (
          <span
            key={kind}
            className="flex items-center justify-center gap-1 bg-muted text-sm font-medium text-foreground"
          >
            <KindLabel kind={kind} />
          </span>
        ))}
      </div>

      {KINDS.map((kind) => {
        const selected = value === kind

        return (
          <button
            key={kind}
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
            onClick={() => onChange(kind)}
          >
            <KindLabel kind={kind} />
          </button>
        )
      })}
    </div>
  )
}
