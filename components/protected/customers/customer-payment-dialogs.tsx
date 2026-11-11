"use client"
import { useId } from "react"
import {
  Controller,
  type FieldValues,
  type Path,
  type UseFormReturn,
} from "react-hook-form"

import { useIsMobile } from "@/hooks/use-mobile"
import { formatBRL } from "@/lib/formatters"
import type {
  InstallmentEditFormValues,
  InstallmentPayFormValues,
  InstallmentPayManyFormValues,
} from "@/lib/installments"
import { maskBRL } from "@/lib/masks"
import { describePayment, type CustomerPayment } from "@/lib/payments"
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
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { HugeiconsIcon } from "@hugeicons/react"
import { Tick02Icon } from "@hugeicons/core-free-icons"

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
      {isSubmitting ? (
        <Spinner />
      ) : (
        <HugeiconsIcon
          icon={Tick02Icon}
          strokeWidth={2}
          data-icon="inline-start"
        />
      )}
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
  canEditAmount,
}: {
  payment: CustomerPayment | null
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: InstallmentPayFormValues) => void | Promise<void>
  isSubmitting: boolean
  form: UseFormReturn<InstallmentPayFormValues>
  /** Paying another value rewrites the installment, which needs the transaction permission. */
  canEditAmount: boolean
}) {
  const isMobile = useIsMobile()
  const formId = useId()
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
        className="sm:max-w-lg"
        bar={{
          title: "Registrar pagamento",
          submit: {
            label: "Registrar",
            form: formId,
            pending: isSubmitting,
            disabled: isSubmitting,
          },
          pending: isSubmitting,
        }}
      >
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Registrar pagamento</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {payment
              ? canEditAmount
                ? `${describePayment(payment)}. Se o valor recebido for outro, ela é atualizada.`
                : `${describePayment(payment)}.`
              : "Informe a data, o valor e o método de pagamento."}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form id={formId} onSubmit={form.handleSubmit(onSubmit)}>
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
                disabled={isSubmitting || !canEditAmount}
                autoFocus={!isMobile && canEditAmount}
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

            <ResponsiveDialogFooter>
              <SubmitButton
                isSubmitting={isSubmitting}
                label="Registrar"
                pendingLabel="Registrando..."
              />
            </ResponsiveDialogFooter>
          </FieldGroup>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function sumAmounts(payments: CustomerPayment[]) {
  return payments
    .reduce((total, payment) => total + Number(payment.amount), 0)
    .toFixed(2)
}

/** One date and method for every selected installment, each paid in full. */
export function CustomerPaymentPayManyDialog({
  payments,
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  form,
}: {
  payments: CustomerPayment[]
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: InstallmentPayManyFormValues) => void | Promise<void>
  isSubmitting: boolean
  form: UseFormReturn<InstallmentPayManyFormValues>
}) {
  const count = payments.length
  const formId = useId()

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
        className="sm:max-w-lg"
        bar={{
          title:
            count === 1
              ? "Registrar pagamento"
              : `Registrar ${count} pagamentos`,
          submit: {
            label: "Registrar",
            form: formId,
            pending: isSubmitting,
            disabled: isSubmitting,
          },
          pending: isSubmitting,
        }}
      >
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {count === 1
              ? "Registrar pagamento"
              : `Registrar ${count} pagamentos`}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {count === 1
              ? `${describePayment(payments[0]!)}, pelo valor em aberto.`
              : `${formatBRL(sumAmounts(payments))} no total, cada parcela pelo seu valor. Ou tudo entra, ou nada.`}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form id={formId} onSubmit={form.handleSubmit(onSubmit)}>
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
                name="paymentMethod"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="payManyMethodField">
                      Método de pagamento
                    </FieldLabel>
                    <FieldContent>
                      <PaymentMethodCombobox
                        id="payManyMethodField"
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
            </div>

            <ResponsiveDialogFooter>
              <SubmitButton
                isSubmitting={isSubmitting}
                label="Registrar"
                pendingLabel="Registrando..."
              />
            </ResponsiveDialogFooter>
          </FieldGroup>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

export function CustomerPaymentEditDialog({
  payment,
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  form,
  canEditAmount,
}: {
  payment: CustomerPayment | null
  isOpen: boolean
  onClose: () => void
  /** Changing the amount needs the transaction permission; the server enforces it. */
  canEditAmount: boolean
  onSubmit: (data: InstallmentEditFormValues) => void | Promise<void>
  isSubmitting: boolean
  form: UseFormReturn<InstallmentEditFormValues>
}) {
  const isMobile = useIsMobile()
  const formId = useId()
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
        className="sm:max-w-lg"
        bar={{
          title: "Editar parcela",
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
          <ResponsiveDialogTitle>Editar parcela</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {payment
              ? `${describePayment(payment)} em ${payment.title}.`
              : "Ajuste o vencimento e o valor da parcela."}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form id={formId} onSubmit={form.handleSubmit(onSubmit)}>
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
                disabled={isSubmitting || !canEditAmount}
                autoFocus={!isMobile && canEditAmount}
              />
            </div>

            <ResponsiveDialogFooter>
              <SubmitButton
                isSubmitting={isSubmitting}
                label="Salvar"
                pendingLabel="Salvando..."
              />
            </ResponsiveDialogFooter>
          </FieldGroup>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
