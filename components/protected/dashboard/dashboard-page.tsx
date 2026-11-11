"use client"

import { useCallback, useMemo, useState } from "react"
import dynamic from "next/dynamic"
import { zodResolver } from "@hookform/resolvers/zod"
import { addDays, format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { useDayConfirmations } from "@/hooks/use-confirmations"
import { useEvents } from "@/hooks/use-events"
import { useHotkey } from "@/hooks/use-hotkey"
import { useSeenMark } from "@/hooks/use-seen-mark"
import { WELCOME_GUIDE_KEY } from "@/components/protected/guide/welcome-guide-key"
import {
  createEventFormSchema,
  createEventFromForm,
  eventPaymentFormSchema,
  getCreateEventDefaults,
  getEventFormValues,
  isEventCanceled,
  startOfLocalDay,
  type CalendarEvent,
  type CreateEventFormInput,
  type SeriesEditScope,
  type EventPaymentFormValues,
} from "@/lib/calendar"
import { eventsOverlappingDay, groupDayAgenda } from "@/lib/dashboard/agenda"
import { parseBRLAmount, toDateValue } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import {
  CalendarEventPaymentDialog,
  type EventPaymentSubmit,
} from "@/components/protected/calendar/calendar-event-payment-dialog"
import { useCalendarNow } from "@/components/protected/calendar/use-calendar-now"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"
import { Skeleton } from "@/components/ui/skeleton"

import { DashboardConfirmations } from "./dashboard-confirmations"
import { DashboardDayAgenda } from "./dashboard-day-agenda"
import { DashboardReportsBanner } from "./dashboard-reports-banner"
import {
  DashboardTodayBar,
  DashboardTodayBarSkeleton,
} from "./dashboard-today-bar"
import { DashboardTomorrowPeek } from "./dashboard-tomorrow-peek"
import { HugeiconsIcon } from "@hugeicons/react"
import { Add01Icon } from "@hugeicons/core-free-icons"

// Neither shows on first paint: the guide only for a first visit, the event
// dialog only once someone opens it. `motion` and the date picker stay out of
// the dashboard's first load.
const WelcomeGuide = dynamic(
  () =>
    import("@/components/protected/guide/welcome-guide").then(
      (mod) => mod.WelcomeGuide
    ),
  { ssr: false }
)
const CalendarEventDialog = dynamic(
  () =>
    import("@/components/protected/calendar/calendar-event-dialog").then(
      (mod) => mod.CalendarEventDialog
    ),
  { ssr: false }
)

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function toWriteInput(event: CalendarEvent) {
  return {
    title: event.title,
    description: event.description ?? null,
    start: event.start,
    end: event.end,
    allDay: event.allDay,
    tone: event.tone,
    customerId: event.customerId ?? null,
  }
}

/** The shell drops its container on this route, so sections carry the gutter. */
const gutter = "container mx-auto px-4 md:px-6"

function capitalizePt(value: string) {
  if (!value) return value

  return value.charAt(0).toLocaleUpperCase("pt-BR") + value.slice(1)
}

type DashboardPageProps = {
  firstName: string
  canReadReports: boolean
}

export function DashboardPage({
  firstName,
  canReadReports,
}: DashboardPageProps) {
  const clock = useCalendarNow()
  const now = useMemo(() => clock ?? new Date(), [clock])
  const today = startOfLocalDay(now)
  const tomorrow = useMemo(() => addDays(today, 1), [today])
  /** Today, plus tomorrow for the peek at the foot of the list. */
  const range = useMemo(() => ({ from: today, to: addDays(today, 2) }), [today])

  const {
    events,
    isLoadingEvents,
    errorEvents,
    refetchEvents,
    permissions,
    isLoadingPermissions,
    errorPermissions,
    refetchPermissions,
    createEventMutation,
    updateEventMutation,
    updateEventSeriesMutation,
    deleteEventMutation,
    setEventWaitingMutation,
    setEventConfirmedMutation,
    setEventCanceledMutation,
    createEventPaymentMutation,
    deleteEventPaymentMutation,
    createEventInstallmentsMutation,
    createEventPendingPaymentMutation,
    deleteEventInstallmentsMutation,
    deleteEventSeriesMutation,
  } = useEvents(range)

  const emptyFormValues = useMemo(
    () => getCreateEventDefaults(today, now),
    [now, today]
  )
  // The guide's chunk is only fetched for someone who has not seen it. Once
  // armed it stays mounted, so marking it seen does not cut its closing
  // animation short.
  const { seen: guideSeen } = useSeenMark(WELCOME_GUIDE_KEY)
  const [guideArmed, setGuideArmed] = useState(false)

  if (!guideSeen && !guideArmed) {
    setGuideArmed(true)
  }

  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false)
  const [paymentEvent, setPaymentEvent] = useState<CalendarEvent | null>(null)

  const form = useForm<CreateEventFormInput>({
    resolver: zodResolver(createEventFormSchema),
    defaultValues: emptyFormValues,
  })

  const paymentForm = useForm<EventPaymentFormValues>({
    resolver: zodResolver(eventPaymentFormSchema),
    defaultValues: {
      occurredOn: toDateValue(new Date()),
      amount: "",
      paymentMethod: null,
      installmentsEnabled: false,
      hasDownPayment: false,
    },
  })

  const canCreate = permissions?.canCreate ?? false
  const canUpdate = permissions?.canUpdate ?? false
  const canDelete = permissions?.canDelete ?? false
  const waitingEnabled = permissions?.waitingEnabled ?? false
  const confirmationsEnabled = permissions?.confirmationsEnabled ?? false
  const confirmationRange = useMemo(
    () => ({ from: today, to: addDays(today, 1) }),
    [today]
  )
  const confirmationRows = useDayConfirmations(
    confirmationRange,
    confirmationsEnabled
  )
  const deletingEventId = deleteEventMutation.isPending
    ? (deleteEventMutation.variables ?? null)
    : null
  const deletingSeriesId = deleteEventSeriesMutation.isPending
    ? (deleteEventSeriesMutation.variables?.id ?? null)
    : null
  const cancelingEventId = setEventCanceledMutation.isPending
    ? (setEventCanceledMutation.variables?.id ?? null)
    : null
  const waitingEventId = setEventWaitingMutation.isPending
    ? (setEventWaitingMutation.variables?.id ?? null)
    : null
  const confirmingEventId = setEventConfirmedMutation.isPending
    ? (setEventConfirmedMutation.variables?.id ?? null)
    : null
  const removingInstallmentsEventId = deleteEventInstallmentsMutation.isPending
    ? (deleteEventInstallmentsMutation.variables?.eventId ?? null)
    : null
  const removingPaymentEventId = deleteEventPaymentMutation.isPending
    ? (deleteEventPaymentMutation.variables?.id ?? null)
    : null

  const openCreate = useCallback(() => {
    if (!canCreate) return

    setSelectedEvent(null)
    form.reset(getCreateEventDefaults(today, now))
    setIsDialogOpen(true)
  }, [canCreate, today, form, now])

  function openEdit(event: CalendarEvent) {
    if (!canUpdate) return

    setSelectedEvent(event)
    form.reset(getEventFormValues(event))
    setIsDialogOpen(true)
  }

  function resetDialog() {
    setSelectedEvent(null)
    setIsDialogOpen(false)
    form.reset(emptyFormValues)
  }

  async function handleDelete(event: CalendarEvent) {
    try {
      await deleteEventMutation.mutateAsync(event.id)

      if (selectedEvent?.id === event.id) {
        resetDialog()
      }

      toast.success("Evento excluído")
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível excluir o evento"))
      throw error
    }
  }

  async function handleCancel(event: CalendarEvent) {
    try {
      await setEventCanceledMutation.mutateAsync({
        id: event.id,
        canceled: true,
      })

      if (selectedEvent?.id === event.id) {
        resetDialog()
      }

      toast.success("Evento cancelado")
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível cancelar o evento"))
      throw error
    }
  }

  function resetPaymentDialog() {
    setPaymentEvent(null)
    setIsPaymentDialogOpen(false)
    paymentForm.reset({
      occurredOn: toDateValue(new Date()),
      amount: "",
      paymentMethod: null,
      installmentsEnabled: false,
      hasDownPayment: false,
    })
  }

  function handleAddPayment(event: CalendarEvent) {
    if (!canUpdate) return

    setPaymentEvent(event)
    paymentForm.reset({
      occurredOn: toDateValue(new Date()),
      amount: "",
      paymentMethod: null,
      installmentsEnabled: false,
      hasDownPayment: false,
    })
    setIsPaymentDialogOpen(true)
  }

  async function handleSubmitPayment(data: EventPaymentSubmit) {
    if (!paymentEvent) return

    const amount = parseBRLAmount(data.amount)

    if (!amount || amount === "0.00") {
      paymentForm.setError("amount", {
        message: "O valor deve ser maior que zero",
      })
      return
    }

    if (data.mode === "pending") {
      try {
        await createEventPendingPaymentMutation.mutateAsync({
          eventId: paymentEvent.id,
          dueDate: data.occurredOn,
          amount,
        })
        toast.success("Pagamento marcado como em aberto")
        resetPaymentDialog()
      } catch (error) {
        toast.error(
          getErrorMessage(
            error,
            "Não foi possível deixar o pagamento em aberto"
          )
        )
      }

      return
    }

    if (data.installmentsEnabled) {
      try {
        await createEventInstallmentsMutation.mutateAsync({
          eventId: paymentEvent.id,
          installments: data.installments.map((installment) => ({
            number: installment.number,
            dueDate: installment.dueDate,
            amount: installment.amount,
          })),
          downPayment: data.hasDownPayment
            ? { paymentMethod: data.paymentMethod }
            : null,
        })
        toast.success("Parcelamento criado")
        resetPaymentDialog()
      } catch (error) {
        toast.error(
          getErrorMessage(error, "Não foi possível criar o parcelamento")
        )
      }

      return
    }

    try {
      await createEventPaymentMutation.mutateAsync({
        id: paymentEvent.id,
        occurredOn: data.occurredOn,
        amount,
        paymentMethod: data.paymentMethod,
      })
      toast.success("Pagamento adicionado")
      resetPaymentDialog()
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Não foi possível adicionar o pagamento")
      )
    }
  }

  async function handleDeleteSeries(event: CalendarEvent) {
    try {
      const result = await deleteEventSeriesMutation.mutateAsync({
        id: event.id,
      })
      toast.success(
        result.count === 1
          ? "Pacote excluído"
          : `Pacote excluído · ${result.count} sessões`
      )
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível excluir o pacote"))
      throw error
    }
  }

  async function handleRemoveInstallments(event: CalendarEvent) {
    try {
      await deleteEventInstallmentsMutation.mutateAsync({ eventId: event.id })
      toast.success("Parcelamento removido")
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Não foi possível remover o parcelamento")
      )
      throw error
    }
  }

  async function handleRemovePayment(event: CalendarEvent) {
    try {
      await deleteEventPaymentMutation.mutateAsync({ id: event.id })
      toast.success("Pagamento removido")
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Não foi possível remover o pagamento")
      )
      throw error
    }
  }

  async function confirmEventById(eventId: string, confirmed: boolean) {
    try {
      await setEventConfirmedMutation.mutateAsync({
        id: eventId,
        confirmed,
      })
      toast.success(confirmed ? "Evento confirmado" : "Confirmação desfeita")
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          confirmed
            ? "Não foi possível confirmar o evento"
            : "Não foi possível desfazer a confirmação"
        )
      )
      throw error
    }
  }

  async function handleToggleConfirmed(
    event: CalendarEvent,
    confirmed: boolean
  ) {
    await confirmEventById(event.id, confirmed)
  }

  async function handleToggleWaiting(event: CalendarEvent, waiting: boolean) {
    try {
      await setEventWaitingMutation.mutateAsync({
        id: event.id,
        waiting,
      })
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          waiting
            ? "Não foi possível marcar como aguardando"
            : "Não foi possível marcar como atendido"
        )
      )
      throw error
    }
  }

  async function handleSubmit(
    data: CreateEventFormInput,
    scope: SeriesEditScope
  ) {
    const parsed = createEventFormSchema.parse(data)
    const event = createEventFromForm(parsed, selectedEvent?.id)
    const input = toWriteInput(event)

    try {
      if (selectedEvent && scope !== "one") {
        const result = await updateEventSeriesMutation.mutateAsync({
          id: selectedEvent.id,
          scope,
          ...input,
        })
        toast.success(
          result.count === 1
            ? "Sessão atualizada"
            : `Pacote atualizado · ${result.count} sessões`
        )
      } else if (selectedEvent) {
        await updateEventMutation.mutateAsync({
          id: selectedEvent.id,
          ...input,
        })
        toast.success(
          selectedEvent.series ? "Sessão atualizada" : "Evento atualizado"
        )
      } else {
        await createEventMutation.mutateAsync(input)
        toast.success("Evento criado")
      }

      resetDialog()
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          selectedEvent
            ? "Não foi possível atualizar o evento"
            : "Não foi possível criar o evento"
        )
      )
    }
  }

  const isLoading = isLoadingEvents || isLoadingPermissions
  const isError = Boolean(errorEvents || errorPermissions) && !isLoading
  const shortcutsEnabled =
    !isDialogOpen && !isPaymentDialogOpen && !isLoading && !isError

  useHotkey({
    key: "n",
    handler: openCreate,
    enabled: shortcutsEnabled && canCreate,
  })

  const sections = useMemo(
    () =>
      groupDayAgenda(events, today, now, {
        waitingEnabled,
      }),
    [events, today, now, waitingEnabled]
  )
  const timed = useMemo(
    () =>
      eventsOverlappingDay(events, today).filter(
        (event) => !event.allDay && !isEventCanceled(event)
      ),
    [events, today]
  )
  const showConfirmations = confirmationsEnabled && confirmationRows.length > 0
  const dateSubtitle = capitalizePt(
    format(today, "EEEE, d 'de' MMMM yyyy", { locale: ptBR })
  )
  const eventHandlers = {
    canUpdate,
    canDelete,
    waitingEnabled,
    confirmationsEnabled,
    deletingEventId,
    cancelingEventId,
    waitingEventId,
    confirmingEventId,
    removingPaymentEventId,
    removingInstallmentsEventId,
    deletingSeriesId,
    onEdit: openEdit,
    onDelete: handleDelete,
    onCancel: handleCancel,
    onToggleWaiting: handleToggleWaiting,
    onToggleConfirmed: handleToggleConfirmed,
    onAddPayment: handleAddPayment,
    onRemovePayment: handleRemovePayment,
    onRemoveInstallments: handleRemoveInstallments,
    onDeleteSeries: handleDeleteSeries,
  }
  // Fetch the dialog's chunk on its first open and keep it mounted afterwards,
  // so closing still plays the exit animation.
  const [eventDialogMounted, setEventDialogMounted] = useState(false)

  if (isDialogOpen && !eventDialogMounted) {
    setEventDialogMounted(true)
  }

  const isSubmitting =
    form.formState.isSubmitting ||
    createEventMutation.isPending ||
    updateEventMutation.isPending ||
    updateEventSeriesMutation.isPending

  return (
    <div className="flex min-w-0 flex-col gap-8">
      {/* The dashboard is where a new account lands, so the guide lives here
          rather than in the shell: it should greet a first visit, not follow
          the user around the app. */}
      {guideArmed ? <WelcomeGuide /> : null}
      <div
        className={cn(
          gutter,
          "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        )}
      >
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            Olá, {firstName}
          </h1>
          <p className="text-muted-foreground">{dateSubtitle}</p>
        </div>
        {canCreate ? (
          <Button
            type="button"
            onClick={openCreate}
            className="w-full sm:w-auto sm:shrink-0"
            aria-label="Novo evento"
            aria-keyshortcuts="n"
          >
            <HugeiconsIcon
              icon={Add01Icon}
              strokeWidth={2}
              data-icon="inline-start"
            />
            Novo evento
            <ShortcutKbd keys={["n"]} data-icon="inline-end" />
          </Button>
        ) : null}
      </div>

      {canReadReports ? (
        // A dismissed banner renders nothing; hide the empty wrapper so it
        // doesn't leave a second gap between the greeting and today.
        <div className={cn(gutter, "empty:hidden")}>
          <DashboardReportsBanner />
        </div>
      ) : null}

      {isError ? (
        <div className={gutter}>
          <ListErrorState
            title="Não foi possível carregar a agenda"
            onRetry={() => {
              void refetchEvents()
              void refetchPermissions()
            }}
          />
        </div>
      ) : isLoading ? (
        <div className={cn(gutter, "flex flex-col gap-6")}>
          <DashboardTodayBarSkeleton />
          <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-xs">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-11 w-full rounded-lg" />
            <Skeleton className="h-11 w-full rounded-lg" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
        </div>
      ) : (
        <div className={cn(gutter, "flex flex-col gap-6")}>
          <DashboardTodayBar
            timed={timed}
            sections={sections}
            today={today}
            now={now}
            {...eventHandlers}
          />
          <div
            className={cn(
              // Explicit single track: an implicit one sizes to its widest
              // line, and one long name would stretch the cards past the page.
              "grid grid-cols-1 items-start gap-6",
              showConfirmations &&
                "lg:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)]"
            )}
          >
            <div className="flex flex-col gap-2 rounded-2xl border bg-card px-2 py-4 shadow-xs sm:px-3 sm:py-5">
              <DashboardDayAgenda
                title="Hoje"
                focusedDate={today}
                now={now}
                sections={sections}
                canCreate={canCreate}
                isToday
                onCreate={openCreate}
                {...eventHandlers}
              />
              <Separator className="my-2" />
              <DashboardTomorrowPeek events={events} tomorrow={tomorrow} />
            </div>

            {showConfirmations ? (
              <DashboardConfirmations
                rows={confirmationRows}
                canUpdate={canUpdate}
                confirmingEventId={confirmingEventId}
                onToggleConfirmed={confirmEventById}
              />
            ) : null}
          </div>
        </div>
      )}

      {eventDialogMounted ? (
        <CalendarEventDialog
          isOpen={isDialogOpen}
          onClose={resetDialog}
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
          selectedEvent={selectedEvent}
          form={form}
        />
      ) : null}
      <CalendarEventPaymentDialog
        isOpen={isPaymentDialogOpen}
        onClose={resetPaymentDialog}
        onSubmit={handleSubmitPayment}
        isSubmitting={
          paymentForm.formState.isSubmitting ||
          createEventPaymentMutation.isPending ||
          createEventInstallmentsMutation.isPending ||
          createEventPendingPaymentMutation.isPending
        }
        canUseInstallments={Boolean(paymentEvent?.customerId)}
        form={paymentForm}
      />
    </div>
  )
}
