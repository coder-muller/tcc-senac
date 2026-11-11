"use client"

import { useCallback, useId } from "react"
import { Controller, type UseFormReturn } from "react-hook-form"

import { useIsMobile } from "@/hooks/use-mobile"
import { useHotkey } from "@/hooks/use-hotkey"
import type { PaymentMethod } from "@/lib/db/schema"
import type { TransactionListItem } from "@/server/transactions/transaction-schema"
import { maskBRL } from "@/lib/masks"
import { CategoryCombobox } from "@/components/protected/settings/categories/category-combobox"
import { PaymentMethodCombobox } from "@/components/protected/finances/payment-method-combobox"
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

import { TransactionTypeToggle } from "./transaction-type-toggle"
import { HugeiconsIcon } from "@hugeicons/react"
import { Tick02Icon } from "@hugeicons/core-free-icons"

export type TransactionFormValues = {
  type: "INCOME" | "EXPENSE"
  description: string
  occurredOn: string
  amount: string
  category: { id: string; name: string } | null
  paymentMethod: PaymentMethod | null
}

type TransactionsDialogProps = {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: TransactionFormValues) => void
  isSubmitting: boolean
  selectedTransaction: TransactionListItem | null
  form: UseFormReturn<TransactionFormValues>
  /** Fires once the close animation has finished. */
  onOpenChangeComplete?: (open: boolean) => void
}

export function TransactionsDialog({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  selectedTransaction,
  form,
  onOpenChangeComplete,
}: TransactionsDialogProps) {
  const isMobile = useIsMobile()
  const formId = useId()
  const handleSave = useCallback(() => {
    if (isSubmitting) {
      return
    }

    void form.handleSubmit(onSubmit)()
  }, [form, isSubmitting, onSubmit])

  useHotkey({
    key: "Enter",
    mod: true,
    handler: handleSave,
    enabled: isOpen && !isSubmitting,
    ignoreWhenTyping: false,
    ignoreWhenOverlay: false,
  })

  return (
    <ResponsiveDialog
      open={isOpen}
      onOpenChangeComplete={onOpenChangeComplete}
      onOpenChange={(open, eventDetails) => {
        if (!open && isSubmitting) {
          eventDetails.cancel()
          return
        }

        if (!open) onClose()
      }}
    >
      <ResponsiveDialogContent
        className="sm:max-w-md"
        bar={{
          title: selectedTransaction ? "Editar transação" : "Nova transação",
          submit: {
            label: "Salvar",
            form: formId,
            pending: isSubmitting,
            disabled: isSubmitting,
          },
          pending: isSubmitting,
        }}
      >
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {selectedTransaction ? "Editar transação" : "Nova transação"}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {selectedTransaction
              ? "Atualize os dados deste lançamento."
              : "Informe se é uma receita ou despesa e o valor."}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form id={formId} onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Controller
              control={form.control}
              name="type"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Tipo</FieldLabel>
                  <FieldContent>
                    <TransactionTypeToggle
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
                      placeholder="Pagamento do evento, aluguel, material"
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

            <Controller
              control={form.control}
              name="category"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="category">Categoria</FieldLabel>
                  <FieldContent>
                    <CategoryCombobox
                      id="category"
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

            <Controller
              control={form.control}
              name="paymentMethod"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="paymentMethod">
                    Método de pagamento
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

            <div className="grid gap-4 md:grid-cols-2">
              <Controller
                control={form.control}
                name="occurredOn"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Data</FieldLabel>
                    <FieldContent>
                      <DatePickerInput
                        id={field.name}
                        name={field.name}
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        disabled={isSubmitting}
                        aria-invalid={fieldState.invalid}
                        aria-label="Data da transação"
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
                    <FieldLabel htmlFor={field.name}>Valor</FieldLabel>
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

            <ResponsiveDialogFooter>
              <Button
                type="submit"
                disabled={isSubmitting}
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
