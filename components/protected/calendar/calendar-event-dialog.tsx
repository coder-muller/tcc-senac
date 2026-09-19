"use client"

import { useCallback } from "react"
import { CheckIcon } from "lucide-react"
import { Controller, type UseFormReturn } from "react-hook-form"

import { useHotkey } from "@/hooks/use-hotkey"

import {
  durationFromTimes,
  eventDurations,
  eventTones,
  formatEndTime,
  hasEventPayment,
  isPresetDuration,
  TONE_COLOR_LABELS,
  type CalendarEvent,
  type CreateEventFormInput,
  type EventDuration,
} from "@/lib/calendar"
import { parseDateValue } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import { CustomerCombobox } from "@/components/protected/customers/customer-combobox"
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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { TimePickerInput } from "@/components/ui/time-picker-input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

const DURATION_LABELS: Record<EventDuration, string> = {
  15: "15 min",
  30: "30 min",
  60: "1 h",
  90: "1 h 30",
}

type CalendarEventDialogProps = {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: CreateEventFormInput) => void | Promise<void>
  isSubmitting: boolean
  selectedEvent: CalendarEvent | null
  form: UseFormReturn<CreateEventFormInput>
}

export function CalendarEventDialog({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  selectedEvent,
  form,
}: CalendarEventDialogProps) {
  const customer = form.watch("customer")
  const allDay = form.watch("allDay")
  const date = form.watch("date")
  const startTime = form.watch("startTime")
  // Money already in carries the customer's name (or the title), so a paid
  // event can move but cannot change who it is for.
  const paid = selectedEvent !== null && hasEventPayment(selectedEvent)
  const titleLocked = customer != null || paid
  const startDate = parseDateValue(date)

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
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md md:max-w-lg lg:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {selectedEvent ? "Editar evento" : "Novo evento"}
          </DialogTitle>
          <DialogDescription>
            {selectedEvent
              ? "Atualize as informações do evento."
              : "Preencha os dados para adicionar um evento ao calendário."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Controller
              control={form.control}
              name="customer"
              render={({ field, fieldState }) => (
                <Field
                  data-invalid={fieldState.invalid}
                  data-disabled={paid || undefined}
                >
                  <FieldLabel htmlFor="customer">Cliente</FieldLabel>
                  <FieldContent>
                    <CustomerCombobox
                      id="customer"
                      value={field.value}
                      disabled={isSubmitting || paid}
                      aria-invalid={fieldState.invalid}
                      onChange={(next) => {
                        field.onChange(next)
                        if (next) {
                          form.setValue("title", next.name, {
                            shouldValidate: true,
                          })
                        }
                      }}
                    />
                    {paid ? (
                      <FieldDescription>
                        Já pago, o cliente e o título ficam como estão.
                      </FieldDescription>
                    ) : null}
                  </FieldContent>
                  {fieldState.error ? (
                    <FieldError>{fieldState.error.message}</FieldError>
                  ) : null}
                </Field>
              )}
            />

            <Controller
              control={form.control}
              name="title"
              render={({ field, fieldState }) => (
                <Field
                  data-invalid={fieldState.invalid}
                  data-disabled={titleLocked || undefined}
                >
                  <FieldLabel htmlFor={field.name}>Título</FieldLabel>
                  <FieldContent>
                    <Input
                      {...field}
                      id={field.name}
                      aria-invalid={fieldState.invalid}
                      placeholder="Nome do evento"
                      disabled={isSubmitting || titleLocked}
                      autoFocus={!titleLocked}
                      value={typeof field.value === "string" ? field.value : ""}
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
                    <Textarea
                      id={field.name}
                      name={field.name}
                      aria-invalid={fieldState.invalid}
                      placeholder="Notas internas, pauta ou observações"
                      disabled={isSubmitting}
                      value={typeof field.value === "string" ? field.value : ""}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      ref={field.ref}
                      maxLength={500}
                      rows={3}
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
              name="allDay"
              render={({ field }) => (
                <Field orientation="horizontal" className="justify-between">
                  <FieldLabel htmlFor="allDay">Dia inteiro</FieldLabel>
                  <Switch
                    id="allDay"
                    checked={field.value}
                    disabled={isSubmitting}
                    onCheckedChange={(checked) => {
                      field.onChange(checked)
                      if (!checked) return

                      const start = form.getValues("date")
                      const end = parseDateValue(form.getValues("endDate"))
                      const startDate = parseDateValue(start)

                      if (!end || (startDate && end < startDate)) {
                        form.setValue("endDate", start)
                      }
                    }}
                  />
                </Field>
              )}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <Controller
                control={form.control}
                name="date"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>
                      {allDay ? "Data inicial" : "Data"}
                    </FieldLabel>
                    <FieldContent>
                      <DatePickerInput
                        id={field.name}
                        name={field.name}
                        value={field.value}
                        onChange={(next) => {
                          field.onChange(next)
                          if (!allDay) return

                          const start = parseDateValue(next)
                          const end = parseDateValue(form.getValues("endDate"))
                          if (start && end && end < start) {
                            form.setValue("endDate", next, {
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

              {allDay ? (
                <Controller
                  control={form.control}
                  name="endDate"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>Data final</FieldLabel>
                      <FieldContent>
                        <DatePickerInput
                          id={field.name}
                          name={field.name}
                          value={field.value}
                          fromDate={startDate ?? undefined}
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
              ) : (
                <Controller
                  control={form.control}
                  name="startTime"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>Início</FieldLabel>
                      <FieldContent>
                        <TimePickerInput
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
              )}
            </div>

            {allDay ? null : (
              <Controller
                control={form.control}
                name="duration"
                render={({ field, fieldState }) => {
                  const preset = isPresetDuration(field.value)
                  const endTime = formatEndTime(String(startTime), field.value)

                  return (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel>Duração</FieldLabel>
                      <FieldContent>
                        <ToggleGroup
                          value={[preset ? String(field.value) : "custom"]}
                          variant="outline"
                          size="sm"
                          spacing={0}
                          className="w-full"
                          aria-label="Duração do evento"
                          onValueChange={(next) => {
                            const selected = next[0]
                            if (selected === "custom") {
                              if (preset) field.onChange(120)
                              return
                            }
                            const parsed = Number(selected)
                            if (isPresetDuration(parsed)) {
                              field.onChange(parsed)
                            }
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
                          <ToggleGroupItem
                            value="custom"
                            className="flex-1 px-1.5 sm:px-2"
                            disabled={isSubmitting}
                          >
                            Outro
                          </ToggleGroupItem>
                        </ToggleGroup>
                        {preset ? (
                          endTime ? (
                            <p className="text-xs text-muted-foreground">
                              Termina às {endTime}
                            </p>
                          ) : null
                        ) : (
                          <div className="grid gap-1.5">
                            <p className="text-xs text-muted-foreground">
                              Término
                            </p>
                            <TimePickerInput
                              id="endTime"
                              name="endTime"
                              value={endTime ?? ""}
                              disabled={isSubmitting}
                              aria-invalid={fieldState.invalid}
                              onChange={(next) => {
                                const minutes = durationFromTimes(
                                  String(startTime),
                                  next
                                )
                                if (minutes != null) {
                                  field.onChange(minutes)
                                }
                              }}
                            />
                          </div>
                        )}
                      </FieldContent>
                      {fieldState.error ? (
                        <FieldError>{fieldState.error.message}</FieldError>
                      ) : null}
                    </Field>
                  )
                }}
              />
            )}

            <Controller
              control={form.control}
              name="tone"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Cor</FieldLabel>
                  <FieldContent>
                    <div className="flex items-center gap-2">
                      {eventTones.map((tone) => {
                        const selected = field.value === tone

                        return (
                          <button
                            key={tone}
                            type="button"
                            data-event-tone={tone}
                            aria-label={TONE_COLOR_LABELS[tone]}
                            aria-pressed={selected}
                            disabled={isSubmitting}
                            onClick={() => field.onChange(tone)}
                            className={cn(
                              "size-7 rounded-full bg-(--event-accent) outline-none",
                              "transition-[box-shadow] duration-150",
                              "focus-visible:ring-2 focus-visible:ring-ring/50",
                              "disabled:opacity-50",
                              selected
                                ? "ring-2 ring-foreground/70 ring-offset-2 ring-offset-background"
                                : "hover:ring-2 hover:ring-foreground/20"
                            )}
                          />
                        )
                      })}
                    </div>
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
