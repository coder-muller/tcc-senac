"use client"

import {
  formatEndTime,
  MAX_EVENT_DURATION_MINUTES,
  MIN_EVENT_DURATION_MINUTES,
} from "@/lib/calendar"
import { Button } from "@/components/ui/button"
import { HugeiconsIcon } from "@hugeicons/react"
import { Add01Icon, MinusSignIcon } from "@hugeicons/core-free-icons"

const STEP_MINUTES = 5

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60

  if (hours === 0) return `${rest} min`
  if (rest === 0) return `${hours} h`

  return `${hours} h ${String(rest).padStart(2, "0")}`
}

type DurationStepperProps = {
  value: number
  startTime: string
  onChange: (minutes: number) => void
  disabled?: boolean
  "aria-invalid"?: boolean
}

/**
 * A duration off the presets, nudged five minutes at a time so a 50-minute
 * session is reachable, with where it lands right under it. An odd length
 * from an old event (52 min) snaps to the step on its first press.
 */
export function DurationStepper({
  value,
  startTime,
  onChange,
  disabled,
  "aria-invalid": ariaInvalid,
}: DurationStepperProps) {
  const endTime = formatEndTime(startTime, value)
  const lower = Math.max(
    MIN_EVENT_DURATION_MINUTES,
    Math.ceil(value / STEP_MINUTES) * STEP_MINUTES - STEP_MINUTES
  )
  const higher = Math.min(
    MAX_EVENT_DURATION_MINUTES,
    Math.floor(value / STEP_MINUTES) * STEP_MINUTES + STEP_MINUTES
  )

  return (
    <div
      role="group"
      aria-label="Duração personalizada"
      data-invalid={ariaInvalid || undefined}
      className="flex items-center gap-2 rounded-lg border bg-muted/40 p-1.5 data-invalid:border-destructive motion-safe:animate-step-fade"
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-lg"
        aria-label="Menos 5 minutos"
        disabled={disabled || value <= MIN_EVENT_DURATION_MINUTES}
        onClick={() => onChange(lower)}
        className="bg-background shadow-xs ring-1 ring-foreground/10 active:scale-[0.96] motion-reduce:active:scale-100"
      >
        <HugeiconsIcon icon={MinusSignIcon} strokeWidth={2} />
      </Button>
      <output
        aria-live="polite"
        className="flex min-w-0 flex-1 flex-col items-center gap-0.5"
      >
        <span className="text-base font-medium tabular-nums">
          {formatDuration(value)}
        </span>
        {endTime ? (
          <span className="text-xs text-muted-foreground tabular-nums">
            até {endTime}
          </span>
        ) : null}
      </output>
      <Button
        type="button"
        variant="ghost"
        size="icon-lg"
        aria-label="Mais 5 minutos"
        disabled={disabled || value >= MAX_EVENT_DURATION_MINUTES}
        onClick={() => onChange(higher)}
        className="bg-background shadow-xs ring-1 ring-foreground/10 active:scale-[0.96] motion-reduce:active:scale-100"
      >
        <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
      </Button>
    </div>
  )
}
