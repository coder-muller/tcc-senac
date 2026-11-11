"use client"

import { useCallback, useId, useMemo, useState } from "react"
import { Controller, type UseFormReturn } from "react-hook-form"

import { useIsMobile } from "@/hooks/use-mobile"
import { useHotkey } from "@/hooks/use-hotkey"
import type { PaymentMethod } from "@/lib/db/schema"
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
import type { CustomerPaymentKind } from "@/server/payments/customer-payment-schema"
import { CalendarInstallmentsEditor } from "@/components/protected/calendar/calendar-installments-editor"
import { PaymentMethodCombobox } from "@/components/protected/finances/payment-method-combobox"
import { CategoryCombobox } from "@/components/protected/settings/categories/category-combobox"
import { Button } from "@/components/ui/button"
import { DatePickerInput } from "@/components/ui/date-picker-input"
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
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { Spinner } from "@/components/ui/spinner"

import { CustomerPaymentKindToggle } from "./customer-payment-kind-toggle"
import { HugeiconsIcon } from "@hugeicons/react"
import { Tick02Icon } from "@hugeicons/core-free-icons"

export type CustomerPaymentFormValues = {
  kind: CustomerPaymentKind
  description: string
  /** The day the money arrived, or the first due date when it has not. */
  date: string
  amount: string
  category: { id: string; name: string } | null
  paymentMethod: PaymentMethod | null
}

export type CustomerPaymentSubmit = CustomerPaymentFormValues & {
  installments: InstallmentDraft[]
}

const DATE_LABEL: Record<CustomerPaymentKind, string> = {
  paid: "Data do pagamento",
  pending: "Vencimento",
  installments: "Primeiro vencimento",
}

const DESCRIPTION: Record<CustomerPaymentKind, string> = {
  paid: "O valor já recebido do cliente, fora de qualquer evento.",
  pending: "Um valor combinado com o cliente para uma data futura.",
  installments: "Divide o valor combinado em parcelas com vencimento próprio.",
}

type CustomerPaymentCreateDialogProps = {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: CustomerPaymentSubmit) => void | Promise<void>
  isSubmitting: boolean
  form: UseFormReturn<CustomerPaymentFormValues>
}

export function CustomerPaymentCreateDialog({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  form,
}: CustomerPaymentCreateDialogProps) {
  const isMobile = useIsMobile()
  const formId = useId()
  const [count, setCount] = useState(MIN_INSTALLMENT_COUNT)
  // Only the rows the user touched are stored; the plan itself is derived, so
  // changing the total or the count never needs an effect to resync.
  const [overrides, setOverrides] = useState<InstallmentOverrides>({})
  const [wasOpen, setWasOpen] = useState(isOpen)

  // The parent also closes the dialog after a successful save, which never
  // reaches `onOpenChange` — resetting on the prop change covers both paths.
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen)

    if (!isOpen) {
      setCount(MIN_INSTALLMENT_COUNT)
      setOverrides({})
    }
  }

  const kind = form.watch("kind")
  const amount = form.watch("amount")
  const date = form.watch("date")

  const totalCents = useMemo(
    () => canonicalAmountToCents(unmaskBRL(amount) || "0.00"),
    [amount]
  )

  const drafts = useMemo<InstallmentDraft[]>(
    () =>
      kind === "installments"
        ? applyInstallmentOverrides({
            totalCents,
            count,
            firstDueDate: date || toDateValue(new Date()),
            overrides,
          })
        : [],
    [count, date, kind, overrides, totalCents]
  )

  const handleSave = useCallback(() => {
    if (isSubmitting) {
      return
    }

    void form.handleSubmit((data) =>
      onSubmit({ ...data, installments: drafts })
    )()
  }, [drafts, form, isSubmitting, onSubmit])

  useHotkey({
    key: "Enter",
    mod: true,
    handler: handleSave,
    enabled: isOpen && !isSubmitting,
    ignoreWhenTyping: false,
    ignoreWhenOverlay: false,
  })

  const hasDifference =
    kind === "installments" && draftsTotalCents(drafts) !== totalCents
  const canSubmit = !isSubmitting && !hasDifference

  return (
    <ResponsiveDialog
      open={isOpen}
      onOpenChange={(open, eventDetails) => {
        if (!open && isSubmitting) {
          eventDetails.cancel()
          return
        }

        if (!open) onClose()
      }}
    >
      <ResponsiveDialogContent
        className="sm:max-w-lg md:max-w-xl"
        bar={{
          title: "Novo pagamento",
          submit: {
            label: "Salvar",
            form: formId,
            pending: isSubmitting,
            disabled: !canSubmit,
          },
          pending: isSubmitting,
        }}
      >
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Novo pagamento</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {DESCRIPTION[kind]}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form
          id={formId}
          onSubmit={form.handleSubmit((data) =>
            onSubmit({ ...data, installments: drafts })
          )}
        >
          <FieldGroup>
            <Controller
              control={form.control}
              name="kind"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Tipo</FieldLabel>
                  <FieldContent>
                    <CustomerPaymentKindToggle
                      value={field.value}
                      disabled={isSubmitting}
                      invalid={fieldState.invalid}
                      onChange={field.onChange}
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
              name="description"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Descrição</FieldLabel>
                  <FieldContent>
                    <Input
                      {...field}
                      id={field.name}
                      aria-invalid={fieldState.invalid}
                      placeholder="Pacote de sessões, produto, acerto"
                      disabled={isSubmitting}
                      autoFocus={!isMobile}
                      maxLength={200}
                    />
                  </FieldContent>
                  {fieldState.error ? (
                    <FieldError>{fieldState.error.message}</FieldError>
                  ) : null}
                </Field>
              )}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <Controller
                control={form.control}
                name="category"
                render={({ field, fieldState }) => (
                  <Field
                    data-invalid={fieldState.invalid}
                    // Alone on its row when there is no method beside it.
                    className={cn(kind !== "paid" && "md:col-span-2")}
                  >
                    <FieldLabel htmlFor="paymentCategory">Categoria</FieldLabel>
                    <FieldContent>
                      <CategoryCombobox
                        id="paymentCategory"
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

              {/* Nothing has been received yet in the other two, so there is
                  no method to record until the payment is registered. */}
              {kind === "paid" ? (
                <Controller
                  control={form.control}
                  name="paymentMethod"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="paymentMethodField">
                        Método de pagamento
                      </FieldLabel>
                      <FieldContent>
                        <PaymentMethodCombobox
                          id="paymentMethodField"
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
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Controller
                control={form.control}
                name="date"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>
                      {DATE_LABEL[kind]}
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
                        aria-label={DATE_LABEL[kind]}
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
                      {kind === "installments" ? "Valor total" : "Valor"}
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

            {kind === "installments" ? (
              <CalendarInstallmentsEditor
                drafts={drafts}
                totalCents={totalCents}
                count={count}
                hasDownPayment={false}
                disabled={isSubmitting}
                onCountChange={setCount}
                onOverridesChange={setOverrides}
              />
            ) : null}

            <ResponsiveDialogFooter>
              <Button
                type="submit"
                disabled={!canSubmit}
                aria-keyshortcuts="Meta+Enter Control+Enter"
              >
                {isSubmitting ? (
                  <Spinner />
                ) : (
                  <HugeiconsIcon
                    icon={Tick02Icon}
                    strokeWidth={2}
                    data-icon="inline-start"
                  />
                )}
                {isSubmitting ? "Salvando..." : "Salvar"}
                {isSubmitting ? null : (
                  <ShortcutKbd keys={["mod", "enter"]} data-icon="inline-end" />
                )}
              </Button>
            </ResponsiveDialogFooter>
          </FieldGroup>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
