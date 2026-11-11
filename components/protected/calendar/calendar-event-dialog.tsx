"use client"

import { useCallback, useId, useMemo, useState } from "react"
import { differenceInMinutes, format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { Controller, type UseFormReturn } from "react-hook-form"

import { useIsMobile } from "@/hooks/use-mobile"
import { useEventSeriesSessions } from "@/hooks/use-events"
import { useHotkey } from "@/hooks/use-hotkey"

import {
  createEventFormSchema,
  createEventFromForm,
  eventDurations,
  eventTones,
  formatEndTime,
  formatMinutesShift,
  formatSessionPosition,
  getSeriesPropagatedChanges,
  normalizeMinutesShift,
  hasEventPayment,
  isPresetDuration,
  seriesEditScopeLabels,
  seriesEditScopes,
  TONE_COLOR_LABELS,
  type CalendarEvent,
  type CreateEventFormInput,
  type EventDuration,
  type EventTone,
  type SeriesEditScope,
  type SeriesPropagatedChange,
  type SeriesSessionSummary,
} from "@/lib/calendar"
import { parseDateValue } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import { DurationStepper } from "@/components/protected/calendar/duration-stepper"
import { CustomerCombobox } from "@/components/protected/customers/customer-combobox"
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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { TimePickerInput } from "@/components/ui/time-picker-input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Radio as RadioPrimitive } from "@base-ui/react/radio"
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowLeft02Icon, Tick02Icon } from "@hugeicons/core-free-icons"

const DURATION_LABELS: Record<EventDuration, string> = {
  15: "15 min",
  30: "30 min",
  60: "1 h",
  90: "1 h 30",
}

type CalendarEventDialogProps = {
  isOpen: boolean
  onClose: () => void
  /** `scope` is "one" unless the edit reaches other sessions of a package. */
  onSubmit: (
    data: CreateEventFormInput,
    scope: SeriesEditScope
  ) => void | Promise<void>
  isSubmitting: boolean
  selectedEvent: CalendarEvent | null
  form: UseFormReturn<CreateEventFormInput>
}

type Step = "form" | "scope"

/** The edit kept aside while the scope step asks how far it reaches. */
type PendingEdit = {
  data: CreateEventFormInput
  next: CalendarEvent
  changes: SeriesPropagatedChange[]
}

export function CalendarEventDialog({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  selectedEvent,
  form,
}: CalendarEventDialogProps) {
  const isMobile = useIsMobile()
  const customer = form.watch("customer")
  const allDay = form.watch("allDay")
  const date = form.watch("date")
  const startTime = form.watch("startTime")
  // Money already in carries the customer's name (or the title), so a paid
  // event can move but cannot change who it is for.
  const paid = selectedEvent !== null && hasEventPayment(selectedEvent)
  const titleLocked = customer != null || paid
  const startDate = parseDateValue(date)
  const session = selectedEvent?.series ? selectedEvent : null

  const formId = useId()
  const [step, setStep] = useState<Step>("form")
  // Forward slides the scope step in from the right, back from the left, so
  // the motion says which way the dialog moved.
  const [direction, setDirection] = useState<"forward" | "back">("forward")
  const [pending, setPending] = useState<PendingEdit | null>(null)
  const [scope, setScope] = useState<SeriesEditScope>("one")
  // "Outro" stays chosen apart from the value, so stepping through a preset
  // length (1 h 30 on the way down to 45 min) keeps the stepper on screen.
  const [customDuration, setCustomDuration] = useState(false)

  // Fetched as soon as a session opens, so the scope step has its counts
  // ready by the time anyone reaches it.
  const sessionsQuery = useEventSeriesSessions(
    isOpen && session ? session.id : null
  )

  const [wasOpen, setWasOpen] = useState(isOpen)

  // The parent closes the dialog after a save, which never reaches
  // `onOpenChange`; resetting on the prop change covers both paths.
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen)

    if (isOpen) {
      setStep("form")
      setDirection("forward")
      setPending(null)
      setScope("one")
      setCustomDuration(!isPresetDuration(form.getValues("duration")))
    }
  }

  const goBack = useCallback(() => {
    setDirection("back")
    setStep("form")
  }, [])

  const submitForm = useCallback(
    (data: CreateEventFormInput) => {
      if (session) {
        const next = createEventFromForm(
          createEventFormSchema.parse(data),
          session.id
        )
        const changes = getSeriesPropagatedChanges(session, next)

        // Only an edit that could reach the other sessions is worth asking
        // about; moving the day or fixing a typo saves straight away.
        if (changes.length > 0) {
          setPending({ data, next, changes })
          setScope("one")
          setDirection("forward")
          setStep("scope")
          return
        }
      }

      return onSubmit(data, "one")
    },
    [onSubmit, session]
  )

  const handleSave = useCallback(() => {
    if (isSubmitting) {
      return
    }

    if (step === "scope" && pending) {
      void onSubmit(pending.data, scope)
      return
    }

    void form.handleSubmit(submitForm)()
  }, [form, isSubmitting, onSubmit, pending, scope, step, submitForm])

  useHotkey({
    key: "Enter",
    mod: true,
    handler: handleSave,
    enabled: isOpen && !isSubmitting,
    ignoreWhenTyping: false,
    ignoreWhenOverlay: false,
  })

  const onScopeStep = step === "scope" && pending !== null && session !== null
  const formTitle = session
    ? "Editar sessão"
    : selectedEvent
      ? "Editar evento"
      : "Novo evento"

  return (
    <ResponsiveDialog
      open={isOpen}
      onOpenChange={(open, eventDetails) => {
        if (!open && isSubmitting) {
          eventDetails.cancel()
          return
        }

        // Escape on the scope step steps back to the form, edits intact.
        if (!open && step === "scope" && eventDetails.reason === "escape-key") {
          eventDetails.cancel()
          goBack()
          return
        }

        if (!open) onClose()
      }}
    >
      {/* The height cap is desktop only: on the phone the sheet is full height
          and the body scrolls on its own. */}
      <ResponsiveDialogContent
        className="sm:max-w-md md:max-h-[90dvh] md:max-w-lg md:overflow-y-auto lg:max-w-xl"
        bar={{
          title: onScopeStep ? "Aplicar a quais sessões?" : formTitle,
          submit: onScopeStep
            ? {
                label: isSubmitting ? "Salvando..." : "Salvar",
                onClick: handleSave,
                pending: isSubmitting,
                disabled: isSubmitting,
              }
            : {
                label: isSubmitting ? "Salvando..." : "Salvar",
                form: formId,
                pending: isSubmitting,
                disabled: isSubmitting,
              },
          onBack: onScopeStep ? goBack : undefined,
          pending: isSubmitting,
        }}
      >
        {step === "scope" && pending && session ? (
          <ScopeStep
            key="scope"
            session={session}
            pending={pending}
            sessions={sessionsQuery.data}
            isLoadingSessions={sessionsQuery.isPending}
            scope={scope}
            onScopeChange={setScope}
            isSubmitting={isSubmitting}
            onBack={goBack}
            onConfirm={handleSave}
            direction={direction}
          />
        ) : (
          <div
            key="form"
            className={cn(
              "flex flex-col gap-6 motion-reduce:animate-step-fade",
              direction === "forward"
                ? "animate-step-forward"
                : "animate-step-back"
            )}
          >
            <ResponsiveDialogHeader>
              <ResponsiveDialogTitle>{formTitle}</ResponsiveDialogTitle>
              <ResponsiveDialogDescription>
                {session
                  ? "Atualize as informações da sessão. Ao salvar, você escolhe se a mudança vale para as outras sessões do pacote."
                  : selectedEvent
                    ? "Atualize as informações do evento."
                    : "Preencha os dados para adicionar um evento ao calendário."}
              </ResponsiveDialogDescription>
            </ResponsiveDialogHeader>
            <form id={formId} onSubmit={form.handleSubmit(submitForm)}>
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
                          autoFocus={!isMobile && !titleLocked}
                          value={
                            typeof field.value === "string" ? field.value : ""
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
                          value={
                            typeof field.value === "string" ? field.value : ""
                          }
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
                              const end = parseDateValue(
                                form.getValues("endDate")
                              )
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
                          <FieldLabel htmlFor={field.name}>
                            Data final
                          </FieldLabel>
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
                      const custom =
                        customDuration || !isPresetDuration(field.value)
                      const endTime = formatEndTime(
                        String(startTime),
                        field.value
                      )

                      return (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel>Duração</FieldLabel>
                          <FieldContent>
                            <ToggleGroup
                              value={[custom ? "custom" : String(field.value)]}
                              variant="outline"
                              size="sm"
                              spacing={0}
                              className="w-full"
                              aria-label="Duração do evento"
                              onValueChange={(next) => {
                                const selected = next[0]
                                if (selected === "custom") {
                                  if (!custom) field.onChange(120)
                                  setCustomDuration(true)
                                  return
                                }
                                const parsed = Number(selected)
                                if (isPresetDuration(parsed)) {
                                  setCustomDuration(false)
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
                            {!custom ? (
                              endTime ? (
                                <p className="text-xs text-muted-foreground">
                                  Termina às {endTime}
                                </p>
                              ) : null
                            ) : (
                              <DurationStepper
                                value={field.value}
                                startTime={String(startTime)}
                                onChange={field.onChange}
                                disabled={isSubmitting}
                                aria-invalid={fieldState.invalid}
                              />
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
                        {/* Each color as a tiny event, tint and edge, so the
                            choice reads as it will on the calendar. */}
                        <RadioGroupPrimitive
                          aria-label="Cor"
                          value={field.value}
                          onValueChange={(next) =>
                            field.onChange(next as EventTone)
                          }
                          disabled={isSubmitting}
                          className="grid grid-cols-3 gap-2 sm:grid-cols-6"
                        >
                          {eventTones.map((tone) => {
                            const selected = field.value === tone

                            return (
                              <RadioPrimitive.Root
                                key={tone}
                                value={tone}
                                data-event-tone={tone}
                                className={cn(
                                  "relative flex h-10 min-w-0 items-center gap-1.5 overflow-hidden rounded-md bg-(--event-bg) pr-2 pl-3 text-left text-sm font-medium text-(--event-fg) outline-none",
                                  "before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-(--event-accent)",
                                  "transition-[box-shadow,scale] duration-150 ease-out-strong active:scale-[0.97] motion-reduce:active:scale-100",
                                  "focus-visible:ring-3 focus-visible:ring-ring/50 data-disabled:opacity-50",
                                  selected
                                    ? "ring-2 ring-(--event-accent)"
                                    : "ring-1 ring-(--event-accent)/15 hover:ring-(--event-accent)/40"
                                )}
                              >
                                <span className="truncate">
                                  {TONE_COLOR_LABELS[tone]}
                                </span>
                                <HugeiconsIcon
                                  icon={Tick02Icon}
                                  strokeWidth={2.5}
                                  aria-hidden
                                  className={cn(
                                    "ml-auto size-3.5 shrink-0 transition-[opacity,scale] duration-150 ease-out-strong",
                                    selected
                                      ? "scale-100 opacity-100"
                                      : "scale-75 opacity-0"
                                  )}
                                />
                              </RadioPrimitive.Root>
                            )
                          })}
                        </RadioGroupPrimitive>
                      </FieldContent>
                      {fieldState.error ? (
                        <FieldError>{fieldState.error.message}</FieldError>
                      ) : null}
                    </Field>
                  )}
                />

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
                      <ShortcutKbd
                        keys={["mod", "enter"]}
                        data-icon="inline-end"
                      />
                    )}
                  </Button>
                </ResponsiveDialogFooter>
              </FieldGroup>
            </form>
          </div>
        )}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

const CHANGE_LABELS: Record<SeriesPropagatedChange, string> = {
  tone: "a cor",
  description: "a descrição",
  allDay: "dia inteiro",
  time: "o horário",
  duration: "a duração",
}

/** "a cor, o horário (+1 h) e a duração (-15 min)" */
function describeChanges(pending: PendingEdit, session: CalendarEvent) {
  const parts = pending.changes.map((change) => {
    if (change === "time") {
      const shift = normalizeMinutesShift(
        pending.next.start.getHours() * 60 +
          pending.next.start.getMinutes() -
          (session.start.getHours() * 60 + session.start.getMinutes())
      )
      return `${CHANGE_LABELS.time} (${formatMinutesShift(shift)})`
    }

    if (change === "duration") {
      const shift =
        differenceInMinutes(pending.next.end, pending.next.start) -
        differenceInMinutes(session.end, session.start)
      return `${CHANGE_LABELS.duration} (${formatMinutesShift(shift)})`
    }

    if (change === "allDay") {
      // The clock only reaches the sessions that had none; the others keep
      // their own.
      return pending.next.allDay
        ? "para dia inteiro"
        : `de dia inteiro para ${format(pending.next.start, "HH:mm")}`
    }

    return CHANGE_LABELS[change]
  })

  if (parts.length === 1) return parts[0]!

  return `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`
}

const formatDay = (date: Date) => format(date, "d MMM", { locale: ptBR })

function formatSpan(sessions: SeriesSessionSummary[]) {
  const first = sessions[0]
  const last = sessions[sessions.length - 1]

  if (!first || !last) return null
  if (first === last) return formatDay(first.start)

  return `de ${formatDay(first.start)} a ${formatDay(last.start)}`
}

function pluralSessions(count: number) {
  return count === 1 ? "1 sessão" : `${count} sessões`
}

type ScopeStepProps = {
  session: CalendarEvent
  pending: PendingEdit
  sessions: SeriesSessionSummary[] | undefined
  isLoadingSessions: boolean
  scope: SeriesEditScope
  onScopeChange: (scope: SeriesEditScope) => void
  isSubmitting: boolean
  onBack: () => void
  onConfirm: () => void
  direction: "forward" | "back"
}

function ScopeStep({
  session,
  pending,
  sessions,
  isLoadingSessions,
  scope,
  onScopeChange,
  isSubmitting,
  onBack,
  onConfirm,
  direction,
}: ScopeStepProps) {
  const id = useId()
  const series = session.series!

  const summaries = useMemo(() => {
    if (!sessions) return null

    // A canceled session has nothing to move; "following" starts where the
    // session was before this edit, which is the order the package keeps.
    const live = sessions.filter((item) => !item.canceled)
    const following = live.filter((item) => item.start >= session.start)
    const now = new Date()
    const past = live.filter((item) => item.end < now).length
    const allSpan = formatSpan(live)
    const followingSpan = formatSpan(following)

    return {
      one: `${formatSessionPosition(series.number, series.total)} · ${format(
        session.start,
        "EEE, d MMM",
        { locale: ptBR }
      )}`,
      following: [pluralSessions(following.length), followingSpan]
        .filter(Boolean)
        .join(", "),
      all: [
        pluralSessions(live.length),
        allSpan,
        past > 0
          ? `${past} já ${past === 1 ? "realizada" : "realizadas"}`
          : null,
      ]
        .filter(Boolean)
        .join(", "),
    } satisfies Record<SeriesEditScope, string>
  }, [series, session, sessions])

  return (
    <div
      className={cn(
        "flex flex-col gap-6 motion-reduce:animate-step-fade",
        direction === "forward" ? "animate-step-forward" : "animate-step-back"
      )}
    >
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>Aplicar a quais sessões?</ResponsiveDialogTitle>
        <ResponsiveDialogDescription className="text-pretty">
          Você mudou {describeChanges(pending, session)}. A data, o cliente e o
          título ficam com cada sessão.
        </ResponsiveDialogDescription>
      </ResponsiveDialogHeader>

      <RadioGroup
        aria-label="Alcance da edição"
        value={scope}
        disabled={isSubmitting}
        onValueChange={(value) => onScopeChange(value as SeriesEditScope)}
        // A focused radio prevents Enter's default so it never clicks, which
        // also hides the keydown from `useHotkey`; the save shortcut is
        // answered here instead.
        onKeyDown={(event) => {
          if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey)) {
            return
          }

          event.preventDefault()
          onConfirm()
        }}
        className="gap-2"
      >
        {seriesEditScopes.map((option) => {
          const itemId = `${id}-${option}`
          const labelId = `${itemId}-label`

          return (
            <label
              key={option}
              htmlFor={itemId}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-3",
                "transition-colors duration-150 hover:bg-muted/40",
                "has-data-checked:border-foreground/30 has-data-checked:bg-muted/40",
                "has-focus-visible:ring-2 has-focus-visible:ring-ring/50",
                "has-disabled:cursor-not-allowed has-disabled:opacity-60"
              )}
            >
              <RadioGroupItem
                id={itemId}
                value={option}
                aria-labelledby={labelId}
                className="mt-0.5"
              />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span id={labelId} className="text-sm font-medium">
                  {seriesEditScopeLabels[option]}
                </span>
                {summaries ? (
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {summaries[option]}
                  </span>
                ) : isLoadingSessions ? (
                  <Skeleton className="mt-1 h-3 w-40" aria-hidden />
                ) : option === "one" ? (
                  // Without the package, the other counts would be guesses.
                  <span className="text-xs text-muted-foreground">
                    {formatSessionPosition(series.number, series.total)}
                  </span>
                ) : null}
              </span>
            </label>
          )
        })}
      </RadioGroup>

      <ResponsiveDialogFooter>
        <Button
          type="button"
          variant="ghost"
          disabled={isSubmitting}
          onClick={onBack}
        >
          <HugeiconsIcon
            icon={ArrowLeft02Icon}
            strokeWidth={2}
            data-icon="inline-start"
          />
          Voltar
        </Button>
        <Button
          type="button"
          disabled={isSubmitting}
          onClick={onConfirm}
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
    </div>
  )
}
