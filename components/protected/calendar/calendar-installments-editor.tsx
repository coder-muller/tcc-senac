"use client"

import { formatBRL, toBRLAmountString } from "@/lib/formatters"
import {
  MAX_INSTALLMENT_COUNT,
  MIN_INSTALLMENT_COUNT,
  draftsTotalCents,
  type InstallmentDraft,
  type InstallmentOverrides,
} from "@/lib/installments"
import { maskBRL, unmaskBRL } from "@/lib/masks"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { DatePickerInput } from "@/components/ui/date-picker-input"
import { FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  MinusSignIcon,
  Add01Icon,
  RotateLeft01Icon,
} from "@hugeicons/core-free-icons"

type CalendarInstallmentsEditorProps = {
  drafts: InstallmentDraft[]
  totalCents: number
  count: number
  hasDownPayment: boolean
  disabled: boolean
  onCountChange: (count: number) => void
  onOverridesChange: (
    update: (overrides: InstallmentOverrides) => InstallmentOverrides
  ) => void
}

function CountStepper({
  count,
  disabled,
  onCountChange,
}: {
  count: number
  disabled: boolean
  onCountChange: (count: number) => void
}) {
  return (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        aria-label="Menos uma parcela"
        disabled={disabled || count <= MIN_INSTALLMENT_COUNT}
        onClick={() => onCountChange(count - 1)}
      >
        <HugeiconsIcon icon={MinusSignIcon} strokeWidth={2} />
      </Button>
      <span
        aria-live="polite"
        className="w-10 text-center text-sm font-medium tabular-nums"
      >
        {count}x
      </span>
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        aria-label="Mais uma parcela"
        disabled={disabled || count >= MAX_INSTALLMENT_COUNT}
        onClick={() => onCountChange(count + 1)}
      >
        <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
      </Button>
    </div>
  )
}

export function CalendarInstallmentsEditor({
  drafts,
  totalCents,
  count,
  hasDownPayment,
  disabled,
  onCountChange,
  onOverridesChange,
}: CalendarInstallmentsEditorProps) {
  const sumCents = draftsTotalCents(drafts)
  const differenceCents = sumCents - totalCents
  const hasDifference = differenceCents !== 0
  const hasFreeRow = drafts.some((draft) => !draft.locked)

  function updateDraft(
    index: number,
    patch: { dueDate?: string; amount?: string }
  ) {
    onOverridesChange((current) => ({
      ...current,
      [index]: { ...current[index], ...patch },
    }))
  }

  function resetDraft(index: number) {
    onOverridesChange((current) => ({
      ...current,
      [index]: { dueDate: current[index]?.dueDate },
    }))
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <FieldLabel className="text-sm">Parcelas</FieldLabel>
        <CountStepper
          count={count}
          disabled={disabled}
          onCountChange={onCountChange}
        />
      </div>

      <div className="overflow-hidden rounded-xl border">
        <div className="max-h-64 overflow-y-auto overscroll-contain">
          {drafts.map((draft, index) => {
            const isDownPayment = hasDownPayment && index === 0

            return (
              <div
                key={draft.key}
                className={cn(
                  "flex items-center gap-2 px-2.5 py-2",
                  index > 0 && "border-t"
                )}
              >
                <span className="flex w-14 shrink-0 items-center justify-center">
                  {isDownPayment ? (
                    <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                      Entrada
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {draft.number}/{drafts.length}
                    </span>
                  )}
                </span>

                <DatePickerInput
                  value={draft.dueDate}
                  disabled={disabled}
                  aria-label={`Vencimento da parcela ${draft.number}`}
                  className="min-w-0 flex-1"
                  onChange={(value) => updateDraft(index, { dueDate: value })}
                />

                <InputGroup className="w-32 shrink-0">
                  <InputGroupAddon>
                    <InputGroupText>R$</InputGroupText>
                  </InputGroupAddon>
                  <InputGroupInput
                    inputMode="numeric"
                    autoComplete="off"
                    disabled={disabled}
                    aria-label={`Valor da parcela ${draft.number}`}
                    className={cn(
                      "tabular-nums",
                      draft.locked && "font-medium"
                    )}
                    value={maskBRL(draft.amount)}
                    onChange={(event) => {
                      updateDraft(index, {
                        amount: unmaskBRL(event.target.value) || "0.00",
                      })
                    }}
                  />
                </InputGroup>

                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Recalcular a parcela ${draft.number}`}
                        disabled={disabled || !draft.locked}
                        className={cn(
                          "shrink-0 text-muted-foreground transition-opacity duration-150 ease-out-strong",
                          draft.locked ? "opacity-100" : "opacity-0"
                        )}
                        onClick={() => resetDraft(index)}
                      >
                        <HugeiconsIcon
                          icon={RotateLeft01Icon}
                          strokeWidth={2}
                        />
                      </Button>
                    }
                  />
                  <TooltipContent>Recalcular automaticamente</TooltipContent>
                </Tooltip>
              </div>
            )
          })}
        </div>

        <div
          className={cn(
            "flex items-center justify-between gap-3 border-t px-3 py-2 text-sm",
            hasDifference ? "bg-destructive/5" : "bg-muted/40"
          )}
        >
          <span className="text-muted-foreground">
            {drafts.length} parcelas
          </span>
          <span className="flex items-center gap-2">
            {hasDifference ? (
              <span className="text-xs font-medium text-destructive tabular-nums">
                {differenceCents > 0 ? "excede " : "faltam "}
                {formatBRL(toBRLAmountString(Math.abs(differenceCents)))}
              </span>
            ) : null}
            <span className="font-medium tabular-nums">
              {formatBRL(toBRLAmountString(sumCents))}
            </span>
          </span>
        </div>
      </div>

      {hasDifference && !hasFreeRow ? (
        <p className="text-xs text-muted-foreground">
          Todas as parcelas foram ajustadas à mão. Recalcule alguma para o total
          fechar em {formatBRL(toBRLAmountString(totalCents))}.
        </p>
      ) : null}
    </div>
  )
}
