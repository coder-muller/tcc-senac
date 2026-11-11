"use client"

import { useCallback, useId, useState, type ReactNode } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { Controller, type UseFormReturn } from "react-hook-form"

import { useIsMobile } from "@/hooks/use-mobile"
import { useHotkey } from "@/hooks/use-hotkey"
import {
  buildSeriesSessions,
  eventDurations,
  formatEndTime,
  hasOverlappingSessions,
  isPresetDuration,
  isSeriesRangeTooLong,
  MAX_SERIES_SESSIONS,
  SERIES_RANGE_ERROR,
  seriesDueModes,
  seriesWeekdayLabels,
  seriesWeekdays,
  seriesWeekdayShortLabels,
  type EventDuration,
  type SeriesFormValues,
  type SeriesSession,
  type SeriesWeekday,
} from "@/lib/calendar"
import {
  canonicalAmountToCents,
  formatBRL,
  parseDateValue,
  toBRLAmountString,
} from "@/lib/formatters"
import { PAYMENT_METHOD_LABEL } from "@/lib/finances/payment-method"
import { maskBRL, unmaskBRL } from "@/lib/masks"
import { cn } from "@/lib/utils"
import { CustomerCombobox } from "@/components/protected/customers/customer-combobox"
import { PaymentMethodCombobox } from "@/components/protected/finances/payment-method-combobox"
import { Button } from "@/components/ui/button"
import { DatePickerInput } from "@/components/ui/date-picker-input"
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import {
  Field,
  FieldContent,
  FieldError,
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
import { Switch } from "@/components/ui/switch"
import { TimePickerInput } from "@/components/ui/time-picker-input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowLeft02Icon,
  ArrowRight01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons"

const DURATION_LABELS: Record<EventDuration, string> = {
  15: "15 min",
  30: "30 min",
  60: "1 h",
  90: "1 h 30",
}

const STEPS = [
  { key: "schedule", label: "Horários" },
  { key: "billing", label: "Cobrança" },
  { key: "review", label: "Revisão" },
] as const

type Step = (typeof STEPS)[number]["key"]

/** Which fields each step owns, so "Continuar" validates only its own. */
const STEP_FIELDS: Record<Step, (keyof SeriesFormValues)[]> = {
  schedule: ["customer", "fromDate", "toDate", "days", "duration"],
  billing: ["amount", "dueMode", "dueDate", "paid", "occurredOn"],
  review: [],
}

function toWeekday(value: string): SeriesWeekday | null {
  const parsed = Number(value)

  return (seriesWeekdays as readonly number[]).includes(parsed)
    ? (parsed as SeriesWeekday)
    : null
}

function formatSessionCount(count: number) {
  return count === 1 ? "1 sessão" : `${count} sessões`
}

function formatDay(value: string, pattern: string) {
  const date = parseDateValue(value)

  return date ? format(date, pattern, { locale: ptBR }) : null
}

function capitalize(value: string) {
  return value.charAt(0).toLocaleUpperCase("pt-BR") + value.slice(1)
}

/** "Ter e qui" from the selected weekdays, in week order. */
function formatWeekdays(days: SeriesFormValues["days"]) {
  const labels = [...days]
    .sort(
      (a, b) =>
        seriesWeekdays.indexOf(a.weekday) - seriesWeekdays.indexOf(b.weekday)
    )
    .map((day) => seriesWeekdayShortLabels[day.weekday].toLowerCase())

  if (labels.length === 0) return null
  if (labels.length === 1) return capitalize(labels[0]!)

  return capitalize(`${labels.slice(0, -1).join(", ")} e ${labels.at(-1)}`)
}

/** A small uppercase heading over a group of fields. */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {title}
      </h3>
      {children}
    </section>
  )
}

function StepIndicator({ current }: { current: number }) {
  return (
    <ol aria-label="Etapas" className="flex items-center gap-6">
      {STEPS.map((item, index) => {
        const done = index < current
        const active = index === current

        return (
          <li
            key={item.key}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex items-center gap-2 text-sm transition-colors duration-200",
              active ? "font-medium text-foreground" : "text-muted-foreground"
            )}
          >
            <span
              aria-hidden
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] tabular-nums transition-colors duration-200",
                active
                  ? "bg-foreground text-background"
                  : done
                    ? "bg-muted text-foreground"
                    : "ring-1 ring-border ring-inset"
              )}
            >
              {done ? (
                <HugeiconsIcon
                  icon={Tick02Icon}
                  strokeWidth={2}
                  className="size-3"
                />
              ) : (
                index + 1
              )}
            </span>
            {item.label}
          </li>
        )
      })}
    </ol>
  )
}

type Summary = {
  customer: string | null
  period: string | null
  weekdays: string | null
  time: string | null
  count: number
  total: string | null
  amount: string | null
  due: string | null
  paid: string | null
}

function SummaryRow({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </dt>
      <dd
        className={cn(
          "text-sm text-pretty tabular-nums",
          value ? "text-foreground" : "text-muted-foreground/60"
        )}
      >
        {value ?? "—"}
      </dd>
    </div>
  )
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
  const formId = useId()
  const [step, setStep] = useState<Step>("schedule")
  // Forward slides the new step in from the right, back from the left, so
  // the motion says which way the form moved.
  const [direction, setDirection] = useState<"forward" | "back">("forward")
  const [perDayTimesEnabled, setPerDayTimesEnabled] = useState(false)
  const [wasOpen, setWasOpen] = useState(isOpen)

  // The parent closes the dialog after a save, which never reaches
  // `onOpenChange`; resetting on the prop change covers both paths.
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen)

    if (isOpen) {
      setStep("schedule")
      setDirection("forward")
      setPerDayTimesEnabled(false)
    }
  }

  const customer = form.watch("customer")
  const fromDate = form.watch("fromDate")
  const toDate = form.watch("toDate")
  const days = form.watch("days")
  const duration = form.watch("duration")
  const amount = form.watch("amount")
  const dueMode = form.watch("dueMode")
  const dueDate = form.watch("dueDate")
  const paid = form.watch("paid")
  const occurredOn = form.watch("occurredOn")
  const paymentMethod = form.watch("paymentMethod")
  const fromDateValue = parseDateValue(fromDate)

  // Cheap enough to derive on every render; the compiler memoizes it.
  const sessions = buildSeriesSessions({ fromDate, toDate, days, duration })
  const count = sessions.length
  const tooMany = count > MAX_SERIES_SESSIONS
  const overlapping = hasOverlappingSessions(sessions)
  const rangeTooLong = isSeriesRangeTooLong(fromDate, toDate)
  const amountCanonical = unmaskBRL(amount)
  const amountCents = canonicalAmountToCents(amountCanonical || "0.00")
  const totalLabel =
    count > 0 && amountCents > 0
      ? formatBRL(toBRLAmountString(amountCents * count))
      : null
  const sharedTime = days[0]?.time ?? "09:00"
  // Own times only mean something with two or more days.
  const perDayTimes = perDayTimesEnabled && days.length > 1
  const stepIndex = STEPS.findIndex((item) => item.key === step)
  const isLast = step === "review"
  const fromLabel = formatDay(fromDate, "d MMM")
  const toLabel = formatDay(toDate, "d MMM")

  const summary: Summary = {
    customer: customer?.name ?? null,
    period: fromLabel && toLabel ? `${fromLabel} – ${toLabel}` : null,
    weekdays: formatWeekdays(days),
    time: perDayTimes && days.length > 1 ? "horários próprios" : sharedTime,
    count,
    total: totalLabel,
    amount: amountCents > 0 ? formatBRL(amountCanonical) : null,
    due:
      dueMode === "single"
        ? formatDay(dueDate, "d 'de' MMM")
        : "No dia de cada sessão",
    paid:
      canPay && paid
        ? [
            formatDay(occurredOn, "d 'de' MMM"),
            paymentMethod ? PAYMENT_METHOD_LABEL[paymentMethod] : null,
          ]
            .filter(Boolean)
            .join(" · ") || "Pago"
        : "Em aberto",
  }

  const goBack = useCallback(() => {
    const previous = STEPS[stepIndex - 1]

    if (previous) {
      setDirection("back")
      setStep(previous.key)
    }
  }, [stepIndex])

  // Not memoized by hand: it reads values derived on every render, and the
  // compiler keeps it stable on its own.
  async function goNext() {
    if (isSubmitting || isLast) return

    const valid = await form.trigger(STEP_FIELDS[step])

    if (!valid) return

    if (step === "schedule" && overlapping) {
      form.setError("days", {
        message: "Há horários do pacote que se sobrepõem",
      })
      return
    }

    if (step === "schedule" && (count === 0 || tooMany)) {
      form.setError("toDate", {
        message: rangeTooLong
          ? SERIES_RANGE_ERROR
          : count === 0
            ? "Nenhuma sessão no período"
            : `O pacote pode ter no máximo ${MAX_SERIES_SESSIONS} sessões`,
      })
      return
    }

    const next = STEPS[stepIndex + 1]

    if (next) {
      setDirection("forward")
      setStep(next.key)
    }
  }

  function handlePrimary() {
    if (isSubmitting) return

    if (isLast) {
      void form.handleSubmit(onSubmit)()
      return
    }

    void goNext()
  }

  useHotkey({
    key: "Enter",
    mod: true,
    handler: handlePrimary,
    enabled: isOpen && !isSubmitting,
    ignoreWhenTyping: false,
    ignoreWhenOverlay: false,
  })

  function toggleWeekday(next: string[]) {
    const selected = new Set(
      next.map(toWeekday).filter((day): day is SeriesWeekday => day !== null)
    )
    const current = form.getValues("days")
    const kept = current.filter((day) => selected.has(day.weekday))
    const added = seriesWeekdays
      .filter(
        (weekday) =>
          selected.has(weekday) && !kept.some((day) => day.weekday === weekday)
      )
      .map((weekday) => ({ weekday, time: sharedTime }))
    const merged = [...kept, ...added].sort(
      (a, b) =>
        seriesWeekdays.indexOf(a.weekday) - seriesWeekdays.indexOf(b.weekday)
    )

    form.setValue("days", merged, { shouldValidate: true, shouldDirty: true })
  }

  function setSharedTime(time: string) {
    form.setValue(
      "days",
      form.getValues("days").map((day) => ({ ...day, time })),
      { shouldValidate: true, shouldDirty: true }
    )
  }

  /** Leaving per-day mode puts every day back on the shared time. */
  function setPerDayTimes(value: boolean) {
    setPerDayTimesEnabled(value)

    if (!value) setSharedTime(sharedTime)
  }

  const selectedWeekdays = days.map((day) => String(day.weekday))
  const rootErrors = [
    form.formState.errors.customer?.message,
    form.formState.errors.toDate?.message,
    form.formState.errors.amount?.message,
  ].filter((message): message is string => Boolean(message))

  const primaryLabel = isLast
    ? count > 0
      ? `Criar ${formatSessionCount(count)}`
      : "Criar pacote"
    : "Continuar"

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
      {/* The height cap is desktop only: on the phone the sheet is full height
          and the body scrolls on its own. */}
      <ResponsiveDialogContent
        className="sm:max-w-md md:max-h-[90dvh] md:max-w-lg md:overflow-y-auto"
        bar={{
          title: "Novo pacote",
          submit: {
            label: isSubmitting ? "Criando..." : primaryLabel,
            shortLabel: isSubmitting
              ? "Criando..."
              : isLast
                ? "Criar"
                : undefined,
            form: formId,
            pending: isSubmitting,
            disabled: isSubmitting || (isLast && (count === 0 || tooMany)),
          },
          onBack: stepIndex > 0 ? goBack : undefined,
          pending: isSubmitting,
        }}
      >
        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-4">
            <StepIndicator current={stepIndex} />
            <div className="flex flex-col gap-1">
              <ResponsiveDialogTitle>Novo pacote</ResponsiveDialogTitle>
              <ResponsiveDialogDescription>
                {step === "schedule"
                  ? "Para quem, em que período e em quais dias."
                  : step === "billing"
                    ? "Quanto custa cada sessão e quando vence."
                    : "Confira as sessões antes de criar."}
              </ResponsiveDialogDescription>
            </div>
          </div>

          <form
            id={formId}
            onSubmit={(event) => {
              event.preventDefault()
              handlePrimary()
            }}
            className="flex flex-col gap-6"
          >
            <div
              key={step}
              className={cn(
                "flex flex-col gap-6 motion-reduce:animate-step-fade",
                direction === "forward"
                  ? "animate-step-forward"
                  : "animate-step-back"
              )}
            >
              {step === "schedule" ? (
                <ScheduleStep
                  form={form}
                  isSubmitting={isSubmitting}
                  lockedCustomer={lockedCustomer}
                  fromDateValue={fromDateValue}
                  selectedWeekdays={selectedWeekdays}
                  onToggleWeekday={toggleWeekday}
                  sharedTime={sharedTime}
                  onSharedTimeChange={setSharedTime}
                  perDayTimes={perDayTimes}
                  onPerDayTimesChange={setPerDayTimes}
                  days={days}
                />
              ) : null}

              {step === "billing" ? (
                <BillingStep
                  form={form}
                  isSubmitting={isSubmitting}
                  canPay={canPay}
                  count={count}
                  totalLabel={totalLabel}
                  dueMode={dueMode}
                  paid={paid}
                />
              ) : null}

              {step === "review" ? (
                <ReviewStep
                  summary={summary}
                  sessions={sessions}
                  rootErrors={rootErrors}
                />
              ) : null}
            </div>

            <ResponsiveDialogFooter className="flex-row items-center justify-between sm:flex-row sm:justify-between">
              <Button
                type="button"
                variant="ghost"
                disabled={isSubmitting || stepIndex === 0}
                onClick={goBack}
                className={cn(stepIndex === 0 && "invisible")}
              >
                <HugeiconsIcon
                  icon={ArrowLeft02Icon}
                  strokeWidth={2}
                  data-icon="inline-start"
                />
                Voltar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || (isLast && (count === 0 || tooMany))}
                aria-keyshortcuts="Meta+Enter Control+Enter"
              >
                {isSubmitting ? (
                  <Spinner />
                ) : isLast ? (
                  <HugeiconsIcon
                    icon={Tick02Icon}
                    strokeWidth={2}
                    data-icon="inline-start"
                  />
                ) : null}
                {isSubmitting ? "Criando..." : primaryLabel}
                {isSubmitting ? null : isLast ? (
                  <ShortcutKbd keys={["mod", "enter"]} data-icon="inline-end" />
                ) : (
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    strokeWidth={2}
                    data-icon="inline-end"
                  />
                )}
              </Button>
            </ResponsiveDialogFooter>
          </form>
        </div>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

type ScheduleStepProps = {
  form: UseFormReturn<SeriesFormValues>
  isSubmitting: boolean
  lockedCustomer: boolean
  fromDateValue: Date | null
  selectedWeekdays: string[]
  onToggleWeekday: (next: string[]) => void
  sharedTime: string
  onSharedTimeChange: (time: string) => void
  perDayTimes: boolean
  onPerDayTimesChange: (value: boolean) => void
  days: SeriesFormValues["days"]
}

function ScheduleStep({
  form,
  isSubmitting,
  lockedCustomer,
  fromDateValue,
  selectedWeekdays,
  onToggleWeekday,
  sharedTime,
  onSharedTimeChange,
  perDayTimes,
  onPerDayTimesChange,
  days,
}: ScheduleStepProps) {
  return (
    <>
      <Section title="Cliente">
        <Controller
          control={form.control}
          name="customer"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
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
      </Section>

      <Section title="Período">
        <div className="grid gap-3 sm:grid-cols-2">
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
                        form.setValue("toDate", next, { shouldValidate: true })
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
      </Section>

      <Section title="Dias e horário">
        <Controller
          control={form.control}
          name="days"
          render={({ fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldContent>
                <ToggleGroup
                  multiple
                  value={selectedWeekdays}
                  variant="outline"
                  size="sm"
                  spacing={0}
                  className="w-full"
                  aria-label="Dias da semana"
                  onValueChange={onToggleWeekday}
                >
                  {seriesWeekdays.map((weekday) => (
                    <ToggleGroupItem
                      key={weekday}
                      value={String(weekday)}
                      aria-label={seriesWeekdayLabels[weekday]}
                      className="flex-1 px-0"
                      disabled={isSubmitting}
                    >
                      {seriesWeekdayShortLabels[weekday]}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </FieldContent>
              {fieldState.error ? (
                <FieldError>{fieldState.error.message}</FieldError>
              ) : null}
            </Field>
          )}
        />

        <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
          <Field>
            <FieldLabel htmlFor="seriesTime">Horário</FieldLabel>
            <FieldContent>
              <TimePickerInput
                id="seriesTime"
                name="seriesTime"
                value={sharedTime}
                onChange={onSharedTimeChange}
                disabled={isSubmitting || perDayTimes}
              />
            </FieldContent>
          </Field>

          <Controller
            control={form.control}
            name="duration"
            render={({ field, fieldState }) => {
              const preset = isPresetDuration(field.value)
              const endTime = formatEndTime(sharedTime, field.value)

              return (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel className="w-full">
                    Duração
                    {endTime && !perDayTimes ? (
                      <span className="ml-auto font-normal text-muted-foreground tabular-nums">
                        até {endTime}
                      </span>
                    ) : null}
                  </FieldLabel>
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
                          className="flex-1 px-1"
                          disabled={isSubmitting}
                        >
                          {DURATION_LABELS[value]}
                        </ToggleGroupItem>
                      ))}
                    </ToggleGroup>
                  </FieldContent>
                  {fieldState.error ? (
                    <FieldError>{fieldState.error.message}</FieldError>
                  ) : null}
                </Field>
              )
            }}
          />
        </div>

        {days.length > 1 ? (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onPerDayTimesChange(!perDayTimes)}
            className="self-start text-xs text-muted-foreground underline-offset-4 transition-colors duration-150 hover:text-foreground hover:underline disabled:opacity-50"
          >
            {perDayTimes
              ? "Usar o mesmo horário em todos os dias"
              : "Horário diferente em algum dia"}
          </button>
        ) : null}

        {perDayTimes && days.length > 1 ? (
          <div className="grid gap-3 rounded-md bg-muted/40 p-3 sm:grid-cols-2">
            {days.map((day, index) => (
              <Controller
                key={day.weekday}
                control={form.control}
                name={`days.${index}.time`}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={`days-${index}-time`}>
                      {seriesWeekdayLabels[day.weekday]}
                    </FieldLabel>
                    <FieldContent>
                      <TimePickerInput
                        id={`days-${index}-time`}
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
            ))}
          </div>
        ) : null}
      </Section>
    </>
  )
}

type BillingStepProps = {
  form: UseFormReturn<SeriesFormValues>
  isSubmitting: boolean
  canPay: boolean
  count: number
  totalLabel: string | null
  dueMode: SeriesFormValues["dueMode"]
  paid: boolean
}

function BillingStep({
  form,
  isSubmitting,
  canPay,
  count,
  totalLabel,
  dueMode,
  paid,
}: BillingStepProps) {
  const isMobile = useIsMobile()
  return (
    <>
      <Section title="Valor">
        <Controller
          control={form.control}
          name="amount"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name} className="w-full">
                Por sessão
                <span className="ml-auto font-normal text-muted-foreground tabular-nums">
                  {totalLabel
                    ? `${formatSessionCount(count)} · ${totalLabel}`
                    : formatSessionCount(count)}
                </span>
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
      </Section>

      <Section title="Vencimento">
        <div className="flex flex-col gap-3">
          <Controller
            control={form.control}
            name="dueMode"
            render={({ field }) => (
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
                <ToggleGroupItem
                  value="session"
                  className="flex-1 px-2"
                  disabled={isSubmitting}
                >
                  No dia de cada sessão
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="single"
                  className="flex-1 px-2"
                  disabled={isSubmitting}
                >
                  Data única
                </ToggleGroupItem>
              </ToggleGroup>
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
          ) : (
            <p className="text-xs text-muted-foreground">
              Cada sessão vence no seu próprio dia.
            </p>
          )}
        </div>
      </Section>

      {canPay ? (
        <Section title="Pagamento">
          <Controller
            control={form.control}
            name="paid"
            render={({ field }) => (
              <label
                htmlFor="seriesPaid"
                className="flex cursor-pointer items-center justify-between gap-4 rounded-md border px-3 py-2.5 transition-colors duration-150 hover:bg-muted/40"
              >
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium">Já pago</span>
                  <span className="text-xs text-muted-foreground">
                    Registra o pagamento de todas as sessões agora.
                  </span>
                </span>
                <Switch
                  id="seriesPaid"
                  checked={field.value}
                  disabled={isSubmitting}
                  onCheckedChange={field.onChange}
                />
              </label>
            )}
          />

          {paid ? (
            <div className="grid gap-3 sm:grid-cols-2">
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
                      Método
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
        </Section>
      ) : null}
    </>
  )
}

function ReviewStep({
  summary,
  sessions,
  rootErrors,
}: {
  summary: Summary
  sessions: SeriesSession[]
  rootErrors: string[]
}) {
  const count = sessions.length

  return (
    <>
      <Section title="Resumo">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-md bg-muted/40 p-3">
          <SummaryRow label="Cliente" value={summary.customer} />
          <SummaryRow label="Período" value={summary.period} />
          <SummaryRow
            label="Dias"
            value={
              summary.weekdays
                ? `${summary.weekdays}${summary.time ? ` · ${summary.time}` : ""}`
                : null
            }
          />
          <SummaryRow
            label="Por sessão"
            value={
              summary.amount
                ? `${summary.amount}${summary.total ? ` · ${summary.total} no total` : ""}`
                : null
            }
          />
          <SummaryRow label="Vencimento" value={summary.due} />
          <SummaryRow label="Pagamento" value={summary.paid} />
        </dl>
      </Section>

      <Section title={formatSessionCount(count)}>
        <ol className="max-h-64 divide-y overflow-y-auto rounded-md border text-sm">
          {sessions.map((session, index) => (
            <li
              key={session.start.toISOString()}
              className="flex items-center gap-3 px-3 py-2"
            >
              <span className="w-8 shrink-0 text-xs text-muted-foreground tabular-nums">
                {index + 1}/{count}
              </span>
              <span className="min-w-0 flex-1 truncate">
                {capitalize(
                  format(session.start, "EEEE, d 'de' MMM", { locale: ptBR })
                )}
              </span>
              <span className="shrink-0 text-muted-foreground tabular-nums">
                {format(session.start, "HH:mm")} –{" "}
                {format(session.end, "HH:mm")}
              </span>
            </li>
          ))}
        </ol>
        {rootErrors.length > 0 ? (
          <div className="flex flex-col gap-1">
            {rootErrors.map((message) => (
              <FieldError key={message}>{message}</FieldError>
            ))}
          </div>
        ) : null}
      </Section>
    </>
  )
}
