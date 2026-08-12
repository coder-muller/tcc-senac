"use client"

import { useEffect, useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import {
  addView,
  createEventFormSchema,
  createEventFromForm,
  getCreateEventDefaults,
  getFakeEvents,
  getWeekDays,
  startOfLocalDay,
  type CreateEventFormInput,
  type CreateEventPrefill,
} from "@/lib/calendar"
import { CalendarEventDialog } from "@/components/protected/calendar/calendar-event-dialog"
import { CalendarMonthView } from "@/components/protected/calendar/calendar-month-view"
import { CalendarTimeGrid } from "@/components/protected/calendar/calendar-time-grid"
import { CalendarToolbar } from "@/components/protected/calendar/calendar-toolbar"
import { useCalendarNow } from "@/components/protected/calendar/use-calendar-now"
import { useCalendarParams } from "@/components/protected/calendar/use-calendar-params"

const emptyFormValues = getCreateEventDefaults(startOfLocalDay(new Date()))

export function CalendarPage() {
  const { view, date, setParams } = useCalendarParams()
  const now = useCalendarNow()
  const [events, setEvents] = useState(() => getFakeEvents())
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const gridDates = useMemo(
    () => (view === "day" ? [date] : getWeekDays(date)),
    [date, view]
  )

  const form = useForm<CreateEventFormInput>({
    resolver: zodResolver(createEventFormSchema),
    defaultValues: emptyFormValues,
  })

  function openCreate(prefill?: CreateEventPrefill) {
    form.reset(getCreateEventDefaults(date, now, prefill))
    setIsDialogOpen(true)
  }

  function resetDialog() {
    setIsDialogOpen(false)
    form.reset(emptyFormValues)
  }

  function handleSubmit(data: CreateEventFormInput) {
    const parsed = createEventFormSchema.parse(data)
    setEvents((current) => [...current, createEventFromForm(parsed)])
    toast.success("Evento criado")
    resetDialog()
  }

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

      if (isDialogOpen) {
        return
      }

      if (event.key === "t" || event.key === "T") {
        setParams({ date: startOfLocalDay(new Date()) })
        return
      }

      if (event.key === "c" || event.key === "C") {
        event.preventDefault()
        form.reset(getCreateEventDefaults(date, now))
        setIsDialogOpen(true)
      }
    }

    window.addEventListener("keydown", onKeyDown)

    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isDialogOpen, now, date, form, setParams])

  const isSubmitting = form.formState.isSubmitting

  return (
    <section
      aria-labelledby="calendar-title"
      className="flex min-h-0 flex-1 flex-col"
    >
      <CalendarToolbar
        date={date}
        view={view}
        onToday={() => setParams({ date: startOfLocalDay(new Date()) })}
        onPrevious={() => setParams({ date: addView(date, view, -1) })}
        onNext={() => setParams({ date: addView(date, view, 1) })}
        onViewChange={(nextView) => setParams({ view: nextView })}
        onCreate={() => openCreate()}
      />
      {view === "month" ? (
        <CalendarMonthView
          date={date}
          events={events}
          onDayClick={(day) => setParams({ view: "day", date: day })}
          onCreateDay={(day) => openCreate({ date: day, allDay: true })}
        />
      ) : (
        <CalendarTimeGrid
          dates={gridDates}
          events={events}
          now={now}
          onDayClick={(day) => setParams({ view: "day", date: day })}
          onCreateSlot={openCreate}
        />
      )}
      <CalendarEventDialog
        isOpen={isDialogOpen}
        onClose={resetDialog}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        form={form}
      />
    </section>
  )
}
