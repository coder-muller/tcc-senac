"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { useEvents } from "@/hooks/use-events"
import {
  addView,
  createEventFormSchema,
  createEventFromForm,
  getCreateEventDefaults,
  getEventFormValues,
  getVisibleRange,
  getWeekDays,
  startOfLocalDay,
  type CalendarEvent,
  type CreateEventFormInput,
} from "@/lib/calendar"
import { CalendarEventDialog } from "@/components/protected/calendar/calendar-event-dialog"
import { CalendarMonthView } from "@/components/protected/calendar/calendar-month-view"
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
    deleteEventMutation,
    setEventWaitingMutation,
  } = useEvents(range)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)
  const gridDates = useMemo(
    () => (view === "day" ? [date] : getWeekDays(date)),
    [date, view]
  )

  const form = useForm<CreateEventFormInput>({
    resolver: zodResolver(createEventFormSchema),
    defaultValues: emptyFormValues,
  })

  const canCreate = permissions?.canCreate ?? false
  const canUpdate = permissions?.canUpdate ?? false
  const canDelete = permissions?.canDelete ?? false
  const waitingEnabled = permissions?.waitingEnabled ?? false
  const deletingEventId = deleteEventMutation.isPending
    ? (deleteEventMutation.variables ?? null)
    : null
  const waitingEventId = setEventWaitingMutation.isPending
    ? (setEventWaitingMutation.variables?.id ?? null)
    : null

  const openCreate = useCallback(() => {
    if (!canCreate) return

    setSelectedEvent(null)
    form.reset(getCreateEventDefaults(date, now ?? new Date()))
    setIsDialogOpen(true)
  }, [canCreate, date, form, now])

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

  async function handleSubmit(data: CreateEventFormInput) {
    const parsed = createEventFormSchema.parse(data)
    const event = createEventFromForm(parsed, selectedEvent?.id)
    const input = toWriteInput(event)

    try {
      if (selectedEvent) {
        await updateEventMutation.mutateAsync({
          id: selectedEvent.id,
          ...input,
        })
        toast.success("Evento atualizado")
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

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return
      }

      const target = event.target as HTMLElement | null

      if (target?.closest("input, textarea, select, [contenteditable=true]")) {
        return
      }

      if (isDialogOpen || isCalendarLoading || isCalendarError) {
        return
      }

      if (event.key === "t" || event.key === "T") {
        setParams({ date: startOfLocalDay(new Date()) })
        return
      }

      if ((event.key === "c" || event.key === "C") && canCreate) {
        event.preventDefault()
        openCreate()
      }
    }

    window.addEventListener("keydown", onKeyDown)

    return () => window.removeEventListener("keydown", onKeyDown)
  }, [
    canCreate,
    isCalendarError,
    isCalendarLoading,
    isDialogOpen,
    openCreate,
    setParams,
  ])

  const isSubmitting =
    form.formState.isSubmitting ||
    createEventMutation.isPending ||
    updateEventMutation.isPending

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
          onToday={() => setParams({ date: startOfLocalDay(new Date()) })}
          onPrevious={() => setParams({ date: addView(date, view, -1) })}
          onNext={() => setParams({ date: addView(date, view, 1) })}
          onViewChange={(nextView) => setParams({ view: nextView })}
          onCreate={openCreate}
        />
        <div className="relative flex min-h-0 flex-1 flex-col">
          {view === "month" ? (
            <CalendarMonthView
              date={date}
              events={events}
              canUpdate={canUpdate}
              canDelete={canDelete}
              waitingEnabled={waitingEnabled}
              deletingEventId={deletingEventId}
              waitingEventId={waitingEventId}
              onDayClick={(day) => setParams({ view: "day", date: day })}
              onEdit={openEdit}
              onDelete={handleDelete}
              onToggleWaiting={handleToggleWaiting}
            />
          ) : (
            <CalendarTimeGrid
              dates={gridDates}
              events={events}
              now={now}
              canUpdate={canUpdate}
              canDelete={canDelete}
              waitingEnabled={waitingEnabled}
              deletingEventId={deletingEventId}
              waitingEventId={waitingEventId}
              onDayClick={(day) => setParams({ view: "day", date: day })}
              onEdit={openEdit}
              onDelete={handleDelete}
              onToggleWaiting={handleToggleWaiting}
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
    </section>
  )
}
