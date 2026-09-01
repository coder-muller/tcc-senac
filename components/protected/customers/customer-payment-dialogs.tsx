"use client"

import { CheckIcon } from "lucide-react"
import {
  Controller,
  type FieldValues,
  type Path,
  type UseFormReturn,
} from "react-hook-form"

import type {
  InstallmentEditFormValues,
  InstallmentPayFormValues,
} from "@/lib/installments"
import { maskBRL } from "@/lib/masks"
import type { CustomerPayment } from "@/lib/payments"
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
import { Spinner } from "@/components/ui/spinner"

import { describePayment } from "./customer-payment-row"

function AmountField<T extends FieldValues>({
  form,
  label,
  disabled,
  autoFocus,
}: {
  form: UseFormReturn<T>
  label: string
  disabled: boolean
  autoFocus?: boolean
}) {
  return (
    <Controller
      control={form.control}
      name={"amount" as Path<T>}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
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
                autoFocus={autoFocus}
                aria-invalid={fieldState.invalid}
                placeholder="0,00"
                disabled={disabled}
                className="tabular-nums"
                value={field.value ?? ""}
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
  )
}

function SubmitButton({
  isSubmitting,
  label,
  pendingLabel,
}: {
  isSubmitting: boolean
  label: string
  pendingLabel: string
}) {
  return (
    <Button type="submit" disabled={isSubmitting}>
      {isSubmitting ? <Spinner /> : <CheckIcon data-icon="inline-start" />}
      {isSubmitting ? pendingLabel : label}
    </Button>
  )
}

export function CustomerPaymentPayDialog({
  payment,
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  form,
}: {
  payment: CustomerPayment | null
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: InstallmentPayFormValues) => void | Promise<void>
  isSubmitting: boolean
  form: UseFormReturn<InstallmentPayFormValues>
}) {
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
          <DialogTitle>Registrar pagamento</DialogTitle>
          <DialogDescription>
            {payment
              ? `${describePayment(payment)}. Se o valor recebido for outro, ela é atualizada.`
              : "Informe a data, o valor e o método de pagamento."}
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

              <AmountField
                form={form}
                label="Valor"
                disabled={isSubmitting}
                autoFocus
              />
            </div>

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

            <DialogFooter>
              <SubmitButton
                isSubmitting={isSubmitting}
                label="Registrar"
                pendingLabel="Registrando..."
              />
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function CustomerPaymentEditDialog({
  payment,
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  form,
}: {
  payment: CustomerPayment | null
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: InstallmentEditFormValues) => void | Promise<void>
  isSubmitting: boolean
  form: UseFormReturn<InstallmentEditFormValues>
}) {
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
          <DialogTitle>Editar parcela</DialogTitle>
          <DialogDescription>
            {payment
              ? `${describePayment(payment)} em ${payment.eventTitle}.`
              : "Ajuste o vencimento e o valor da parcela."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <div className="grid gap-4 md:grid-cols-2">
              <Controller
                control={form.control}
                name="dueDate"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Vencimento</FieldLabel>
                    <FieldContent>
                      <DatePickerInput
                        id={field.name}
                        name={field.name}
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        disabled={isSubmitting}
                        aria-invalid={fieldState.invalid}
                        aria-label="Vencimento da parcela"
                      />
                    </FieldContent>
                    {fieldState.error ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : null}
                  </Field>
                )}
              />

              <AmountField
                form={form}
                label="Valor"
                disabled={isSubmitting}
                autoFocus
              />
            </div>

            <DialogFooter>
              <SubmitButton
                isSubmitting={isSubmitting}
                label="Salvar"
                pendingLabel="Salvando..."
              />
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  )
}
