"use client"

import { useCallback } from "react"
import { CheckIcon } from "lucide-react"
import { Controller, type UseFormReturn } from "react-hook-form"

import { useHotkey } from "@/hooks/use-hotkey"
import type { EventPaymentFormValues } from "@/lib/calendar"
import { maskBRL } from "@/lib/masks"
import { PaymentMethodCombobox } from "@/components/protected/finances/payment-method-combobox"
import { Button } from "@/components/ui/button"
import { DatePickerInput } from "@/components/ui/date-picker-input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import { Spinner } from "@/components/ui/spinner"

type CalendarEventPaymentDialogProps = {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: EventPaymentFormValues) => void | Promise<void>
  isSubmitting: boolean
  form: UseFormReturn<EventPaymentFormValues>
}

export function CalendarEventPaymentDialog({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  form,
}: CalendarEventPaymentDialogProps) {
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
    <Dialog
      open={isOpen}
      onOpenChange={(open, eventDetails) => {
        if (!open && isSubmitting) {
          eventDetails.cancel()
          return
        }

        if (!open) onClose()
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Adicionar pagamento</DialogTitle>
          <DialogDescription>
            Informe a data, o valor e, se quiser, o método de pagamento.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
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
                        aria-label="Data do pagamento"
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
                          autoFocus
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

            <DialogFooter>
              <Button
                type="submit"
                disabled={isSubmitting}
                aria-keyshortcuts="Meta+Enter Control+Enter"
              >
                {isSubmitting ? (
                  <Spinner />
                ) : (
                  <CheckIcon data-icon="inline-start" />
                )}
                {isSubmitting ? "Adicionando..." : "Adicionar"}
                {isSubmitting ? null : (
                  <ShortcutKbd keys={["mod", "enter"]} data-icon="inline-end" />
                )}
              </Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  )
}
