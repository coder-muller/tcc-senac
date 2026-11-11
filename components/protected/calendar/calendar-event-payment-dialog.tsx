"use client"

import { useCallback, useId, useMemo, useRef, useState } from "react"
import { addDays } from "date-fns"
import { Controller, type UseFormReturn } from "react-hook-form"

import { useIsMobile } from "@/hooks/use-mobile"
import { useHotkey } from "@/hooks/use-hotkey"
import type { EventPaymentFormValues } from "@/lib/calendar"
import { canonicalAmountToCents, toDateValue } from "@/lib/formatters"
import {
  MIN_INSTALLMENT_COUNT,
  applyInstallmentOverrides,
  draftsTotalCents,
  type InstallmentDraft,
  type InstallmentOverrides,
} from "@/lib/installments"
import { maskBRL, unmaskBRL } from "@/lib/masks"
import { cn } from "@/lib/utils"
import { PaymentMethodCombobox } from "@/components/protected/finances/payment-method-combobox"
import { Button } from "@/components/ui/button"
import { DatePickerInput } from "@/components/ui/date-picker-input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu"
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import {
  SplitButton,
  SplitButtonAction,
  SplitButtonTrigger,
} from "@/components/ui/split-button"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

import { CalendarInstallmentsEditor } from "./calendar-installments-editor"
import { HugeiconsIcon } from "@hugeicons/react"
import { Tick02Icon, Clock01Icon, Cash01Icon } from "@hugeicons/core-free-icons"

/** Matches the id the date field renders with, so the menu can focus it. */
const OCCURRED_ON_FIELD_ID = "occurredOn"

/** "paid" settles the event now; "pending" records a promise for a later date. */
export type EventPaymentMode = "paid" | "pending"

export type EventPaymentSubmit = EventPaymentFormValues & {
  installments: InstallmentDraft[]
  mode: EventPaymentMode
}

type CalendarEventPaymentDialogProps = {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: EventPaymentSubmit) => void | Promise<void>
  isSubmitting: boolean
  form: UseFormReturn<EventPaymentFormValues>
  /** Installments hang off a customer, so an unlinked event cannot use them. */
  canUseInstallments: boolean
}

export function CalendarEventPaymentDialog({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  form,
  canUseInstallments,
}: CalendarEventPaymentDialogProps) {
  const isMobile = useIsMobile()
  const formId = useId()
  const [count, setCount] = useState(MIN_INSTALLMENT_COUNT)
  // Only the rows the user touched are stored; the plan itself is derived, so
  // changing the total or the count never needs an effect to resync.
  const [overrides, setOverrides] = useState<InstallmentOverrides>({})
  const [mode, setMode] = useState<EventPaymentMode>("paid")
  const [wasOpen, setWasOpen] = useState(isOpen)
  // Set when a menu choice lands; consumed once the menu is fully closed and
  // Base UI has finished restoring focus to the trigger.
  const focusDateOnMenuClose = useRef(false)

  // The parent also closes the dialog after a successful save, which never
  // reaches `onOpenChange` — resetting on the prop change covers both paths.
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen)

    if (!isOpen) {
      setCount(MIN_INSTALLMENT_COUNT)
      setOverrides({})
      setMode("paid")
    }
  }

  const installmentsEnabled = form.watch("installmentsEnabled")
  const hasDownPayment = form.watch("hasDownPayment")
  const amount = form.watch("amount")
  const occurredOn = form.watch("occurredOn")

  const totalCents = useMemo(
    () => canonicalAmountToCents(unmaskBRL(amount) || "0.00"),
    [amount]
  )

  const drafts = useMemo<InstallmentDraft[]>(
    () =>
      installmentsEnabled
        ? applyInstallmentOverrides({
            totalCents,
            count,
            firstDueDate: occurredOn || toDateValue(new Date()),
            overrides,
          })
        : [],
    [count, installmentsEnabled, occurredOn, overrides, totalCents]
  )

  function resetPlan() {
    setCount(MIN_INSTALLMENT_COUNT)
    setOverrides({})
    setMode("paid")
  }

  /**
   * A promise is almost always for a later day, so entering the pending mode
   * nudges the untouched default forward instead of leaving it on today.
   */
  function changeMode(next: EventPaymentMode) {
    setMode(next)

    if (next === "pending" && occurredOn === toDateValue(new Date())) {
      form.setValue("occurredOn", toDateValue(addDays(new Date(), 1)))
    }
  }

  function handleModeChange(next: EventPaymentMode) {
    focusDateOnMenuClose.current = true
    changeMode(next)
  }

  function handleMenuClosed(open: boolean) {
    if (open || !focusDateOnMenuClose.current) {
      return
    }

    focusDateOnMenuClose.current = false

    const input = document.getElementById(OCCURRED_ON_FIELD_ID)

    if (input instanceof HTMLInputElement) {
      input.focus()
      input.select()
    }
  }

  const handleSave = useCallback(() => {
    if (isSubmitting) {
      return
    }

    void form.handleSubmit((data) =>
      onSubmit({ ...data, installments: drafts, mode })
    )()
  }, [drafts, form, isSubmitting, mode, onSubmit])

  useHotkey({
    key: "Enter",
    mod: true,
    handler: handleSave,
    enabled: isOpen && !isSubmitting,
    ignoreWhenTyping: false,
    ignoreWhenOverlay: false,
  })

  const hasDifference =
    installmentsEnabled && draftsTotalCents(drafts) !== totalCents
  const canSubmit = !isSubmitting && !hasDifference
  const isPending = mode === "pending"
  const showPaymentMethod =
    !isPending && (!installmentsEnabled || hasDownPayment)
  /** A plan without a down payment is already fully open, so the choice
   * only makes sense for a single, one-shot payment. */
  const showModeMenu = !installmentsEnabled

  const switchRow = (
    <div className="flex items-center justify-between gap-6 rounded-xl border px-3 py-2.5">
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">
          Pagamento parcelado
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {canUseInstallments
            ? "Divide o valor em parcelas com vencimento próprio."
            : "Vincule um cliente ao evento para parcelar."}
        </p>
      </div>
      <Switch
        checked={installmentsEnabled}
        disabled={isSubmitting || !canUseInstallments}
        aria-label="Pagamento parcelado"
        className="shrink-0"
        onCheckedChange={(checked) => {
          form.setValue("installmentsEnabled", checked)

          if (!checked) {
            form.setValue("hasDownPayment", false)
            resetPlan()
          }
        }}
      />
    </div>
  )

  const submitLabel = isPending
    ? isSubmitting
      ? "Marcando..."
      : "Marcar como em aberto"
    : isSubmitting
      ? "Adicionando..."
      : "Adicionar"

  const submitIcon = isSubmitting ? (
    <Spinner />
  ) : isPending ? (
    <HugeiconsIcon
      icon={Clock01Icon}
      strokeWidth={2}
      data-icon="inline-start"
    />
  ) : (
    <HugeiconsIcon icon={Tick02Icon} strokeWidth={2} data-icon="inline-start" />
  )

  const submitContent = (
    <>
      {submitIcon}
      {submitLabel}
    </>
  )

  const barLabel = isPending ? "Marcar como em aberto" : "Adicionar pagamento"

  const footer = showModeMenu ? (
    <DropdownMenu onOpenChangeComplete={handleMenuClosed}>
      <SplitButton>
        <SplitButtonAction
          type="submit"
          disabled={!canSubmit}
          aria-keyshortcuts="Meta+Enter Control+Enter"
        >
          {submitContent}
        </SplitButtonAction>
        <SplitButtonTrigger
          type="button"
          disabled={isSubmitting}
          aria-label="Escolher como registrar"
        />
      </SplitButton>
      <DropdownMenuContent align="end" side="top" sideOffset={6}>
        <DropdownMenuRadioGroup
          value={mode}
          onValueChange={(value) => handleModeChange(value as EventPaymentMode)}
        >
          <DropdownMenuRadioItem
            value="paid"
            closeOnClick
            className="items-start"
          >
            <HugeiconsIcon
              icon={Cash01Icon}
              strokeWidth={2}
              className="mt-0.5"
            />
            <span className="flex flex-col gap-0.5">
              <span className="font-medium">Adicionar pagamento</span>
              <span className="text-xs text-muted-foreground">
                O cliente já acertou.
              </span>
            </span>
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem
            value="pending"
            closeOnClick
            className="items-start"
            disabled={!canUseInstallments}
          >
            <HugeiconsIcon
              icon={Clock01Icon}
              strokeWidth={2}
              className="mt-0.5"
            />
            <span className="flex flex-col gap-0.5">
              <span className="font-medium">Marcar como em aberto</span>
              <span className="text-xs text-muted-foreground">
                {canUseInstallments
                  ? "O cliente combinou de acertar depois."
                  : "Vincule um cliente ao evento."}
              </span>
            </span>
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  ) : (
    <Button
      type="submit"
      disabled={!canSubmit}
      aria-keyshortcuts="Meta+Enter Control+Enter"
    >
      {submitContent}
      {isSubmitting ? null : (
        <ShortcutKbd keys={["mod", "enter"]} data-icon="inline-end" />
      )}
    </Button>
  )

  return (
    <ResponsiveDialog
      open={isOpen}
      onOpenChange={(open, eventDetails) => {
        if (!open && isSubmitting) {
          eventDetails.cancel()
          return
        }

        if (!open) {
          resetPlan()
          onClose()
        }
      }}
    >
      <ResponsiveDialogContent
        className={cn(
          "transition-[max-width] duration-200 ease-out-strong motion-reduce:transition-none",
          installmentsEnabled ? "sm:max-w-lg" : "sm:max-w-md"
        )}
        bar={{
          title: barLabel,
          submit: {
            label: isSubmitting
              ? isPending
                ? "Marcando..."
                : "Adicionando..."
              : barLabel,
            shortLabel: isSubmitting
              ? isPending
                ? "Marcando..."
                : "Adicionando..."
              : isPending
                ? "Marcar"
                : "Adicionar",
            form: formId,
            pending: isSubmitting,
            disabled: !canSubmit,
          },
          pending: isSubmitting,
        }}
      >
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {isPending ? "Marcar como em aberto" : "Adicionar pagamento"}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {isPending
              ? "Registre a data combinada e o valor. Fica em aberto até o acerto."
              : installmentsEnabled
                ? "Informe o valor total e ajuste as parcelas como preferir."
                : "Informe a data, o valor e, se quiser, o método de pagamento."}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form
          id={formId}
          onSubmit={form.handleSubmit((data) =>
            onSubmit({ ...data, installments: drafts, mode })
          )}
        >
          <FieldGroup>
            {/* The footer's split menu is the desktop way to switch mode and
                the phone has no footer, so the same choice lives here. */}
            {isMobile && showModeMenu ? (
              <ToggleGroup
                value={[mode]}
                variant="outline"
                size="sm"
                spacing={0}
                className="w-full"
                aria-label="Como registrar"
                onValueChange={(next) => {
                  const selected = next[0]
                  if (selected === "paid" || selected === "pending") {
                    changeMode(selected)
                  }
                }}
              >
                <ToggleGroupItem
                  value="paid"
                  className="flex-1 px-2"
                  disabled={isSubmitting}
                >
                  Já pago
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="pending"
                  className="flex-1 px-2"
                  disabled={isSubmitting || !canUseInstallments}
                >
                  Em aberto
                </ToggleGroupItem>
              </ToggleGroup>
            ) : null}

            <div className="grid gap-4 md:grid-cols-2">
              <Controller
                control={form.control}
                name="occurredOn"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>
                      {isPending
                        ? "Vencimento"
                        : installmentsEnabled
                          ? "Primeiro vencimento"
                          : "Data"}
                    </FieldLabel>
                    <FieldContent>
                      <DatePickerInput
                        id={field.name}
                        name={field.name}
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        disabled={isSubmitting}
                        aria-invalid={fieldState.invalid}
                        aria-label={
                          isPending
                            ? "Vencimento"
                            : installmentsEnabled
                              ? "Primeiro vencimento"
                              : "Data do pagamento"
                        }
                      />
                    </FieldContent>
                    {fieldState.error ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : null}
                  </Field>
                )}
              />

              <Controller
                control={form.control}
                name="amount"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>
                      {installmentsEnabled ? "Valor total" : "Valor"}
                    </FieldLabel>
                    <FieldContent>
                      <InputGroup>
                        <InputGroupAddon>
                          <InputGroupText>R$</InputGroupText>
                        </InputGroupAddon>
                        <InputGroupInput
                          id={field.name}
                          name={field.name}
                          inputMode="numeric"
                          autoComplete="off"
                          autoFocus={!isMobile}
                          aria-invalid={fieldState.invalid}
                          placeholder="0,00"
                          disabled={isSubmitting}
                          className="tabular-nums"
                          value={field.value}
                          onChange={(event) =>
                            field.onChange(maskBRL(event.target.value))
                          }
                          onBlur={field.onBlur}
                          ref={field.ref}
                        />
                      </InputGroup>
                    </FieldContent>
                    {fieldState.error ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : null}
                  </Field>
                )}
              />
            </div>

            {isPending ? null : canUseInstallments ? (
              switchRow
            ) : (
              <Tooltip>
                <TooltipTrigger render={<div>{switchRow}</div>} />
                <TooltipContent>
                  Vincule um cliente ao evento para parcelar
                </TooltipContent>
              </Tooltip>
            )}

            {installmentsEnabled ? (
              <>
                <div className="flex items-center justify-between gap-6 rounded-xl border px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      Entrada
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      A primeira parcela já entra como paga.
                    </p>
                  </div>
                  <Switch
                    checked={hasDownPayment}
                    disabled={isSubmitting}
                    aria-label="Entrada"
                    className="shrink-0"
                    onCheckedChange={(checked) =>
                      form.setValue("hasDownPayment", checked)
                    }
                  />
                </div>

                <CalendarInstallmentsEditor
                  drafts={drafts}
                  totalCents={totalCents}
                  count={count}
                  hasDownPayment={hasDownPayment}
                  disabled={isSubmitting}
                  onCountChange={setCount}
                  onOverridesChange={setOverrides}
                />
              </>
            ) : null}

            {showPaymentMethod ? (
              <Controller
                control={form.control}
                name="paymentMethod"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="paymentMethod">
                      {installmentsEnabled
                        ? "Método de pagamento da entrada"
                        : "Método de pagamento"}
                    </FieldLabel>
                    <FieldContent>
                      <PaymentMethodCombobox
                        id="paymentMethod"
                        value={field.value}
                        disabled={isSubmitting}
                        aria-invalid={fieldState.invalid}
                        onChange={field.onChange}
                      />
                    </FieldContent>
                    {fieldState.error ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : null}
                  </Field>
                )}
              />
            ) : null}

            <ResponsiveDialogFooter>{footer}</ResponsiveDialogFooter>
          </FieldGroup>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
