"use client"

import { useCallback } from "react"
import { CheckIcon, PlusIcon, XIcon } from "lucide-react"
import { Controller, useFieldArray, type UseFormReturn } from "react-hook-form"

import { useHotkey } from "@/hooks/use-hotkey"
import {
  buildSeriesSessions,
  eventDurations,
  formatEndTime,
  isPresetDuration,
  MAX_SERIES_SESSIONS,
  seriesDueModeLabels,
  seriesDueModes,
  seriesWeekdayLabels,
  seriesWeekdays,
  type EventDuration,
  type SeriesFormValues,
  type SeriesWeekday,
} from "@/lib/calendar"
import {
  canonicalAmountToCents,
  formatBRL,
  parseDateValue,
  toBRLAmountString,
} from "@/lib/formatters"
import { maskBRL, unmaskBRL } from "@/lib/masks"
import { CustomerCombobox } from "@/components/protected/customers/customer-combobox"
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { TimePickerInput } from "@/components/ui/time-picker-input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

const DURATION_LABELS: Record<EventDuration, string> = {
  15: "15 min",
  30: "30 min",
  60: "1 h",
  90: "1 h 30",
}

const weekdayItems = seriesWeekdays.map((weekday) => ({
  value: String(weekday),
  label: seriesWeekdayLabels[weekday],
}))

function toWeekday(value: string): SeriesWeekday | null {
  const parsed = Number(value)

  return (seriesWeekdays as readonly number[]).includes(parsed)
    ? (parsed as SeriesWeekday)
    : null
}

function formatSessionCount(count: number) {
  return count === 1 ? "1 sessão" : `${count} sessões`
}

type CalendarSeriesDialogProps = {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: SeriesFormValues) => void | Promise<void>
  isSubmitting: boolean
  form: UseFormReturn<SeriesFormValues>
  /** On a customer's own page the package is theirs; the field stays put. */
  lockedCustomer?: boolean
  /** Paying on creation books transactions, so it needs that permission. */
  canPay: boolean
}

export function CalendarSeriesDialog({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  form,
  lockedCustomer = false,
  canPay,
}: CalendarSeriesDialogProps) {
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "days",
  })

  const fromDate = form.watch("fromDate")
  const toDate = form.watch("toDate")
  const days = form.watch("days")
  const duration = form.watch("duration")
  const amount = form.watch("amount")
  const dueMode = form.watch("dueMode")
  const paid = form.watch("paid")
  const fromDateValue = parseDateValue(fromDate)

  // Cheap enough to derive on every render; the compiler memoizes it.
  const sessions = buildSeriesSessions({ fromDate, toDate, days, duration })
  const count = sessions.length
  const tooMany = count > MAX_SERIES_SESSIONS
  const amountCents = canonicalAmountToCents(unmaskBRL(amount) || "0.00")
  const totalLabel =
    count > 0 && amountCents > 0
      ? formatBRL(toBRLAmountString(amountCents * count))
      : null

  const handleSave = useCallback(() => {
    if (isSubmitting) return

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

  const submitLabel =
    count > 0 && !tooMany
      ? `Criar ${formatSessionCount(count)}`
      : "Criar pacote"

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
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md md:max-w-lg lg:max-w-xl">
        <DialogHeader>
          <DialogTitle>Novo pacote</DialogTitle>
          <DialogDescription>
            Um período de sessões para um cliente, com uma cobrança por sessão.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Controller
              control={form.control}
              name="customer"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="seriesCustomer">Cliente</FieldLabel>
                  <FieldContent>
                    <CustomerCombobox
                      id="seriesCustomer"
                      value={field.value}
                      disabled={isSubmitting || lockedCustomer}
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
                name="fromDate"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Início</FieldLabel>
                    <FieldContent>
                      <DatePickerInput
                        id={field.name}
                        name={field.name}
                        value={field.value}
                        onChange={(next) => {
                          field.onChange(next)

                          const start = parseDateValue(next)
                          const end = parseDateValue(form.getValues("toDate"))

                          if (start && end && end < start) {
                            form.setValue("toDate", next, {
                              shouldValidate: true,
                            })
                          }
                        }}
                        onBlur={field.onBlur}
                        disabled={isSubmitting}
                        aria-invalid={fieldState.invalid}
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
                name="toDate"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Fim</FieldLabel>
                    <FieldContent>
                      <DatePickerInput
                        id={field.name}
                        name={field.name}
                        value={field.value}
                        fromDate={fromDateValue ?? undefined}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        disabled={isSubmitting}
                        aria-invalid={fieldState.invalid}
                      />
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
              name="days"
              render={({ fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Dias e horários</FieldLabel>
                  <FieldContent>
                    <div className="flex flex-col gap-2">
                      {fields.map((row, index) => (
                        <div
                          key={row.id}
                          className="grid grid-cols-[1fr_auto_auto] items-start gap-2"
                        >
                          <Controller
                            control={form.control}
                            name={`days.${index}.weekday`}
                            render={({ field }) => (
                              <Select
                                items={weekdayItems}
                                value={String(field.value)}
                                onValueChange={(next) => {
                                  const weekday = toWeekday(String(next))
                                  if (weekday !== null) field.onChange(weekday)
                                }}
                                disabled={isSubmitting}
                              >
                                <SelectTrigger
                                  aria-label={`Dia da semana ${index + 1}`}
                                  className="w-full"
                                >
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent alignItemWithTrigger={false}>
                                  <SelectGroup>
                                    {weekdayItems.map((item) => (
                                      <SelectItem
                                        key={item.value}
                                        value={item.value}
                                      >
                                        {item.label}
                                      </SelectItem>
                                    ))}
                                  </SelectGroup>
                                </SelectContent>
                              </Select>
                            )}
                          />
                          <Controller
                            control={form.control}
                            name={`days.${index}.time`}
                            render={({ field, fieldState: timeState }) => (
                              <div className="flex flex-col gap-1">
                                <TimePickerInput
                                  id={`days-${index}-time`}
                                  name={field.name}
                                  value={field.value}
                                  onChange={field.onChange}
                                  onBlur={field.onBlur}
                                  disabled={isSubmitting}
                                  aria-invalid={timeState.invalid}
                                  aria-label={`Horário ${index + 1}`}
                                />
                                {timeState.error ? (
                                  <FieldError>
                                    {timeState.error.message}
                                  </FieldError>
                                ) : null}
                              </div>
                            )}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Remover dia ${index + 1}`}
                            disabled={isSubmitting || fields.length === 1}
                            onClick={() => remove(index)}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <XIcon />
                          </Button>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isSubmitting}
                        onClick={() => {
                          const last = fields[fields.length - 1]
                          const lastValues = last
                            ? form.getValues(`days.${fields.length - 1}`)
                            : null
                          const lastIndex = lastValues
                            ? seriesWeekdays.indexOf(lastValues.weekday)
                            : -1
                          const nextWeekday =
                            seriesWeekdays[
                              (lastIndex + 1) % seriesWeekdays.length
                            ] ?? 1

                          append({
                            weekday: nextWeekday,
                            time: lastValues?.time ?? "09:00",
                          })
                        }}
                        className="self-start"
                      >
                        <PlusIcon data-icon="inline-start" />
                        Adicionar dia
                      </Button>
                    </div>
                  </FieldContent>
                  {fieldState.error ? (
                    <FieldError>{fieldState.error.message}</FieldError>
                  ) : null}
                </Field>
              )}
            />

            <Controller
              control={form.control}
              name="duration"
              render={({ field, fieldState }) => {
                const preset = isPresetDuration(field.value)
                const firstTime = days[0]?.time ?? ""
                const endTime = firstTime
                  ? formatEndTime(firstTime, field.value)
                  : null

                return (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel>Duração de cada sessão</FieldLabel>
                    <FieldContent>
                      <ToggleGroup
                        value={[preset ? String(field.value) : ""]}
                        variant="outline"
                        size="sm"
                        spacing={0}
                        className="w-full"
                        aria-label="Duração de cada sessão"
                        onValueChange={(next) => {
                          const parsed = Number(next[0])
                          if (isPresetDuration(parsed)) field.onChange(parsed)
                        }}
                      >
                        {eventDurations.map((value) => (
                          <ToggleGroupItem
                            key={value}
                            value={String(value)}
                            className="flex-1 px-1.5 sm:px-2"
                            disabled={isSubmitting}
                          >
                            {DURATION_LABELS[value]}
                          </ToggleGroupItem>
                        ))}
                      </ToggleGroup>
                      {endTime && days.length === 1 ? (
                        <p className="text-xs text-muted-foreground">
                          Termina às {endTime}
                        </p>
                      ) : null}
                    </FieldContent>
                    {fieldState.error ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : null}
                  </Field>
                )
              }}
            />

            <Controller
              control={form.control}
              name="amount"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>Valor por sessão</FieldLabel>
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
                    <p
                      className="text-xs text-muted-foreground tabular-nums"
                      aria-live="polite"
                    >
                      {tooMany
                        ? `O pacote pode ter no máximo ${MAX_SERIES_SESSIONS} sessões.`
                        : count === 0
                          ? "Nenhuma sessão no período."
                          : totalLabel
                            ? `${formatSessionCount(count)} · ${totalLabel} no total`
                            : formatSessionCount(count)}
                    </p>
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
                name="dueMode"
                render={({ field }) => (
                  <Field>
                    <FieldLabel>Vencimento</FieldLabel>
                    <FieldContent>
                      <ToggleGroup
                        value={[field.value]}
                        variant="outline"
                        size="sm"
                        spacing={0}
                        className="w-full"
                        aria-label="Vencimento das sessões"
                        onValueChange={(next) => {
                          const selected = next[0]
                          if (
                            selected === seriesDueModes[0] ||
                            selected === seriesDueModes[1]
                          ) {
                            field.onChange(selected)
                          }
                        }}
                      >
                        {seriesDueModes.map((mode) => (
                          <ToggleGroupItem
                            key={mode}
                            value={mode}
                            className="flex-1 px-1.5 sm:px-2"
                            disabled={isSubmitting}
                          >
                            {mode === "session" ? "Por sessão" : "Data única"}
                          </ToggleGroupItem>
                        ))}
                      </ToggleGroup>
                      <p className="text-xs text-muted-foreground">
                        {seriesDueModeLabels[field.value]}
                      </p>
                    </FieldContent>
                  </Field>
                )}
              />

              {dueMode === "single" ? (
                <Controller
                  control={form.control}
                  name="dueDate"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>Vence em</FieldLabel>
                      <FieldContent>
                        <DatePickerInput
                          id={field.name}
                          name={field.name}
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          disabled={isSubmitting}
                          aria-invalid={fieldState.invalid}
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

            {canPay ? (
              <Controller
                control={form.control}
                name="paid"
                render={({ field }) => (
                  <Field orientation="horizontal" className="justify-between">
                    <FieldLabel htmlFor="seriesPaid">Já pago</FieldLabel>
                    <Switch
                      id="seriesPaid"
                      checked={field.value}
                      disabled={isSubmitting}
                      onCheckedChange={field.onChange}
                    />
                  </Field>
                )}
              />
            ) : null}

            {canPay && paid ? (
              <div className="grid gap-4 md:grid-cols-2">
                <Controller
                  control={form.control}
                  name="occurredOn"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>
                        Data do pagamento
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
                      <FieldLabel htmlFor="seriesPaymentMethod">
                        Método de pagamento
                      </FieldLabel>
                      <FieldContent>
                        <PaymentMethodCombobox
                          id="seriesPaymentMethod"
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
            ) : null}

            <DialogFooter>
              <Button
                type="submit"
                disabled={isSubmitting || count === 0 || tooMany}
                aria-keyshortcuts="Meta+Enter Control+Enter"
              >
                {isSubmitting ? (
                  <Spinner />
                ) : (
                  <CheckIcon data-icon="inline-start" />
                )}
                {isSubmitting ? "Criando..." : submitLabel}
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
