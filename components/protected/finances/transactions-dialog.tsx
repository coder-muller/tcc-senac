"use client"

import { useCallback } from "react"
import { ArrowDownLeftIcon, ArrowUpRightIcon, CheckIcon } from "lucide-react"
import { Controller, type UseFormReturn } from "react-hook-form"

import { useHotkey } from "@/hooks/use-hotkey"
import type { TransactionListItem } from "@/server/transactions/transaction-schema"
import { maskBRL } from "@/lib/masks"
import { CategoryCombobox } from "@/components/protected/settings/categories/category-combobox"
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
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { Spinner } from "@/components/ui/spinner"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

import { TRANSACTION_TYPE_LABEL } from "./transaction-labels"

export type TransactionFormValues = {
  type: "INCOME" | "EXPENSE"
  description: string
  occurredOn: string
  amount: string
  category: { id: string; name: string } | null
}

type TransactionsDialogProps = {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: TransactionFormValues) => void
  isSubmitting: boolean
  selectedTransaction: TransactionListItem | null
  form: UseFormReturn<TransactionFormValues>
}

export function TransactionsDialog({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  selectedTransaction,
  form,
}: TransactionsDialogProps) {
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
          <DialogTitle>
            {selectedTransaction ? "Editar transação" : "Nova transação"}
          </DialogTitle>
          <DialogDescription>
            {selectedTransaction
              ? "Atualize os dados deste lançamento."
              : "Informe se é uma receita ou despesa e o valor."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Controller
              control={form.control}
              name="type"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Tipo</FieldLabel>
                  <FieldContent>
                    <ToggleGroup
                      value={[field.value]}
                      variant="outline"
                      size="sm"
                      spacing={0}
                      className="w-full"
                      aria-label="Tipo da transação"
                      onValueChange={(next) => {
                        const selected = next[0]
                        if (selected === "INCOME" || selected === "EXPENSE") {
                          field.onChange(selected)
                        }
                      }}
                    >
                      <ToggleGroupItem
                        value="INCOME"
                        className="flex-1"
                        disabled={isSubmitting}
                      >
                        <ArrowDownLeftIcon data-icon="inline-start" />
                        {TRANSACTION_TYPE_LABEL.INCOME}
                      </ToggleGroupItem>
                      <ToggleGroupItem
                        value="EXPENSE"
                        className="flex-1"
                        disabled={isSubmitting}
                      >
                        <ArrowUpRightIcon data-icon="inline-start" />
                        {TRANSACTION_TYPE_LABEL.EXPENSE}
                      </ToggleGroupItem>
                    </ToggleGroup>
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
                      autoFocus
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
                {isSubmitting ? "Salvando..." : "Salvar"}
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
