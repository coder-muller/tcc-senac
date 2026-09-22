"use client"

import { useCallback, useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { useEvents } from "@/hooks/use-events"
import { useHotkey } from "@/hooks/use-hotkey"
import { useTransactionPermissions } from "@/hooks/use-transactions"
import {
  addView,
  calendarViews,
  createEventFormSchema,
  createEventFromForm,
  eventPaymentFormSchema,
  getCreateEventDefaults,
  getEventFormValues,
  getSeriesFormDefaults,
  getVisibleRange,
  getWeekDays,
  seriesFormSchema,
  startOfLocalDay,
  type CalendarEvent,
  type CreateEventFormInput,
  type SeriesEditScope,
  type EventPaymentFormValues,
  type SeriesFormValues,
} from "@/lib/calendar"
import { parseBRLAmount, toDateValue } from "@/lib/formatters"
import { CalendarEventDialog } from "@/components/protected/calendar/calendar-event-dialog"
import {
  CalendarEventPaymentDialog,
  type EventPaymentSubmit,
} from "@/components/protected/calendar/calendar-event-payment-dialog"
import { CalendarMonthView } from "@/components/protected/calendar/calendar-month-view"
import { CalendarSeriesDialog } from "@/components/protected/calendar/calendar-series-dialog"
import { buildSeriesInput } from "@/components/protected/calendar/series-submit"
import { CalendarStatusOverlay } from "@/components/protected/calendar/calendar-status-overlay"
import { CalendarTimeGrid } from "@/components/protected/calendar/calendar-time-grid"
import { CalendarToolbar } from "@/components/protected/calendar/calendar-toolbar"
import { CalendarWaitingQueue } from "@/components/protected/calendar/calendar-waiting-queue"
import { useCalendarNow } from "@/components/protected/calendar/use-calendar-now"
import { useCalendarParams } from "@/components/protected/calendar/use-calendar-params"

const emptyFormValues = getCreateEventDefaults(startOfLocalDay(new Date()))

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

export function CalendarPage() {
  const { view, date, setParams } = useCalendarParams()
  const now = useCalendarNow()
  const range = useMemo(() => getVisibleRange(date, view), [date, view])
  const {
    events,
    isLoadingEvents,
    isFetchingEvents,
    errorEvents,
    refetchEvents,
    permissions,
    isLoadingPermissions,
    isFetchingPermissions,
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
    createEventSeriesMutation,
    deleteEventSeriesMutation,
  } = useEvents(range)
  const { data: transactionPermissions } = useTransactionPermissions()
  const canCreateTransaction = transactionPermissions?.canCreate ?? false
  const [isSeriesDialogOpen, setIsSeriesDialogOpen] = useState(false)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false)
  const [paymentEvent, setPaymentEvent] = useState<CalendarEvent | null>(null)
  const gridDates = useMemo(
    () => (view === "day" ? [date] : getWeekDays(date)),
    [date, view]
  )

  const form = useForm<CreateEventFormInput>({
    resolver: zodResolver(createEventFormSchema),
    defaultValues: emptyFormValues,
  })

  const seriesForm = useForm<SeriesFormValues>({
    resolver: zodResolver(seriesFormSchema),
    defaultValues: getSeriesFormDefaults(startOfLocalDay(new Date())),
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
  const sessionsEnabled = permissions?.sessionsEnabled ?? false
  const deletingSeriesId = deleteEventSeriesMutation.isPending
    ? (deleteEventSeriesMutation.variables?.id ?? null)
    : null
  const deletingEventId = deleteEventMutation.isPending
    ? (deleteEventMutation.variables ?? null)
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
    form.reset(getCreateEventDefaults(date, now ?? new Date()))
    setIsDialogOpen(true)
  }, [canCreate, date, form, now])

  const openCreateSeries = useCallback(() => {
    if (!canCreate || !sessionsEnabled) return

    seriesForm.reset(getSeriesFormDefaults(date))
    setIsSeriesDialogOpen(true)
  }, [canCreate, date, seriesForm, sessionsEnabled])

  function resetSeriesDialog() {
    setIsSeriesDialogOpen(false)
    seriesForm.reset(getSeriesFormDefaults(startOfLocalDay(new Date())))
  }

  async function handleSubmitSeries(data: SeriesFormValues) {
    const input = buildSeriesInput(data)

    if ("error" in input) {
      seriesForm.setError(input.path, { message: input.error })
      return
    }

    try {
      const result = await createEventSeriesMutation.mutateAsync(input.data)
      toast.success(
        result.count === 1
          ? "Pacote criado com 1 sessão"
          : `Pacote criado com ${result.count} sessões`
      )
      resetSeriesDialog()
    } catch (error) {
      toast.error(getErrorMessage(error, "Não foi possível criar o pacote"))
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

  async function handleToggleConfirmed(
    event: CalendarEvent,
    confirmed: boolean
  ) {
    try {
      await setEventConfirmedMutation.mutateAsync({
        id: event.id,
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

  const isCalendarLoading = isLoadingEvents || isLoadingPermissions
  const isCalendarError =
    Boolean(errorEvents || errorPermissions) && !isCalendarLoading
  const shortcutsEnabled =
    !isDialogOpen &&
    !isPaymentDialogOpen &&
    !isSeriesDialogOpen &&
    !isCalendarLoading &&
    !isCalendarError

  const goToday = useCallback(() => {
    setParams({ date: startOfLocalDay(new Date()) })
  }, [setParams])

  const goPrevious = useCallback(() => {
    setParams({ date: addView(date, view, -1) })
  }, [date, setParams, view])

  const goNext = useCallback(() => {
    setParams({ date: addView(date, view, 1) })
  }, [date, setParams, view])

  const cycleView = useCallback(() => {
    const currentIndex = calendarViews.indexOf(view)
    const nextView = calendarViews[(currentIndex + 1) % calendarViews.length]

    if (!nextView) return

    setParams({ view: nextView })
  }, [setParams, view])

  useHotkey({
    key: "n",
    handler: openCreate,
    enabled: shortcutsEnabled && canCreate,
  })

  useHotkey({
    key: "p",
    handler: openCreateSeries,
    enabled: shortcutsEnabled && canCreate && sessionsEnabled,
  })

  useHotkey({
    key: "t",
    handler: goToday,
    enabled: shortcutsEnabled,
  })

  useHotkey({
    key: "ArrowLeft",
    handler: goPrevious,
    enabled: shortcutsEnabled,
  })

  useHotkey({
    key: "ArrowRight",
    handler: goNext,
    enabled: shortcutsEnabled,
  })

  useHotkey({
    key: ".",
    handler: cycleView,
    enabled: shortcutsEnabled,
  })

  const isSubmitting =
    form.formState.isSubmitting ||
    createEventMutation.isPending ||
    updateEventMutation.isPending ||
    updateEventSeriesMutation.isPending

  return (
    <section
      aria-labelledby="calendar-title"
      aria-busy={isCalendarLoading || undefined}
      className="relative flex min-h-0 flex-1 flex-col"
    >
      <div
        className="flex min-h-0 flex-1 flex-col"
        inert={isCalendarLoading || isCalendarError ? true : undefined}
      >
        <CalendarToolbar
          date={date}
          view={view}
          canCreate={canCreate}
          canCreateSeries={sessionsEnabled}
          onToday={goToday}
          onPrevious={goPrevious}
          onNext={goNext}
          onViewChange={(nextView) => setParams({ view: nextView })}
          onCreate={openCreate}
          onCreateSeries={openCreateSeries}
        />
        <div className="relative flex min-h-0 flex-1 flex-col">
          {view === "month" ? (
            <CalendarMonthView
              date={date}
              events={events}
              canUpdate={canUpdate}
              canDelete={canDelete}
              waitingEnabled={waitingEnabled}
              confirmationsEnabled={confirmationsEnabled}
              deletingEventId={deletingEventId}
              cancelingEventId={cancelingEventId}
              waitingEventId={waitingEventId}
              confirmingEventId={confirmingEventId}
              removingPaymentEventId={removingPaymentEventId}
              removingInstallmentsEventId={removingInstallmentsEventId}
              deletingSeriesId={deletingSeriesId}
              onDayClick={(day) => setParams({ view: "day", date: day })}
              onEdit={openEdit}
              onDelete={handleDelete}
              onCancel={handleCancel}
              onToggleWaiting={handleToggleWaiting}
              onToggleConfirmed={handleToggleConfirmed}
              onAddPayment={handleAddPayment}
              onRemovePayment={handleRemovePayment}
              onRemoveInstallments={handleRemoveInstallments}
              onDeleteSeries={handleDeleteSeries}
            />
          ) : (
            <CalendarTimeGrid
              dates={gridDates}
              events={events}
              now={now}
              canUpdate={canUpdate}
              canDelete={canDelete}
              waitingEnabled={waitingEnabled}
              confirmationsEnabled={confirmationsEnabled}
              deletingEventId={deletingEventId}
              cancelingEventId={cancelingEventId}
              waitingEventId={waitingEventId}
              confirmingEventId={confirmingEventId}
              removingPaymentEventId={removingPaymentEventId}
              removingInstallmentsEventId={removingInstallmentsEventId}
              deletingSeriesId={deletingSeriesId}
              onDayClick={(day) => setParams({ view: "day", date: day })}
              onEdit={openEdit}
              onDelete={handleDelete}
              onCancel={handleCancel}
              onToggleWaiting={handleToggleWaiting}
              onToggleConfirmed={handleToggleConfirmed}
              onAddPayment={handleAddPayment}
              onRemovePayment={handleRemovePayment}
              onRemoveInstallments={handleRemoveInstallments}
              onDeleteSeries={handleDeleteSeries}
            />
          )}
          {waitingEnabled ? (
            <CalendarWaitingQueue
              events={events}
              now={now}
              canUpdate={canUpdate}
              waitingEventId={waitingEventId}
              onToggleWaiting={handleToggleWaiting}
            />
          ) : null}
        </div>
      </div>
      <CalendarStatusOverlay
        isLoading={isCalendarLoading}
        isError={isCalendarError}
        isRetrying={isFetchingEvents || isFetchingPermissions}
        onRetry={() => {
          void refetchEvents()
          void refetchPermissions()
        }}
      />
      <CalendarEventDialog
        isOpen={isDialogOpen}
        onClose={resetDialog}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        selectedEvent={selectedEvent}
        form={form}
      />
      <CalendarSeriesDialog
        isOpen={isSeriesDialogOpen}
        onClose={resetSeriesDialog}
        onSubmit={handleSubmitSeries}
        isSubmitting={
          seriesForm.formState.isSubmitting ||
          createEventSeriesMutation.isPending
        }
        canPay={canCreateTransaction}
        form={seriesForm}
      />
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
    </section>
  )
}
