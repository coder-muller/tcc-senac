"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { CalendarEvent, SeriesSessionSummary } from "@/lib/calendar"
import { paymentsKeys } from "@/hooks/payments-keys"
import { transactionsKeys } from "@/hooks/use-transactions"
import { useRealtimeConnected } from "@/components/providers/realtime-provider"
import { createEvent } from "@/server/events/create-event"
import { createEventInstallments } from "@/server/events/create-event-installments"
import { createEventPayment } from "@/server/events/create-event-payment"
import { createEventPendingPayment } from "@/server/events/create-event-pending-payment"
import { createEventSeries } from "@/server/events/create-event-series"
import { deleteEvent } from "@/server/events/delete-event"
import { deleteEventSeries } from "@/server/events/delete-event-series"
import { deleteEventInstallments } from "@/server/events/delete-event-installments"
import { deleteEventPayment } from "@/server/events/delete-event-payment"
import type {
  CreateEventInput,
  SetEventCanceledInput,
  SetEventConfirmedInput,
  SetEventWaitingInput,
  UpdateEventInput,
} from "@/server/events/event-schema"
import type {
  CreateEventPaymentInput,
  DeleteEventPaymentInput,
} from "@/server/events/event-payment-schema"
import type {
  CreateEventInstallmentsInput,
  CreateEventPendingPaymentInput,
  DeleteEventInstallmentsInput,
} from "@/server/events/installment-schema"
import { getEventPermissions } from "@/server/events/get-event-permissions"
import type {
  CreateEventSeriesInput,
  DeleteEventSeriesInput,
  UpdateEventSeriesInput,
} from "@/server/events/series-schema"
import { getEventSeriesSessions } from "@/server/events/get-event-series-sessions"
import { getEvents } from "@/server/events/get-events"
import { setEventCanceled } from "@/server/events/set-event-canceled"
import { setEventConfirmed } from "@/server/events/set-event-confirmed"
import { scheduleInvalidation } from "@/hooks/realtime-invalidation"
import { setEventWaiting } from "@/server/events/set-event-waiting"
import { updateEvent } from "@/server/events/update-event"
import { updateEventSeries } from "@/server/events/update-event-series"

export const eventsKeys = {
  all: ["events"] as const,
  list: (params: { from: string; to: string }) => ["events", params] as const,
  permissions: ["events", "permissions"] as const,
  seriesSessions: (eventId: string) =>
    ["events", "series", eventId, "sessions"] as const,
  customerAgenda: (
    customerId: string,
    params: { search: string; filter: string; sort: string; page: number }
  ) => ["events", "customer", customerId, "agenda", params] as const,
}

const EVENTS_REFETCH_INTERVAL_MS = 30_000

function reviveCalendarEvent(event: CalendarEvent): CalendarEvent {
  return {
    ...event,
    start: new Date(event.start),
    end: new Date(event.end),
    waitingAt: event.waitingAt ? new Date(event.waitingAt) : undefined,
    canceledAt: event.canceledAt ? new Date(event.canceledAt) : undefined,
    confirmedAt: event.confirmedAt ? new Date(event.confirmedAt) : undefined,
  }
}

function patchEventWaiting(
  current: unknown,
  eventId: string,
  waitingAt: Date | undefined
) {
  if (!Array.isArray(current)) {
    return current
  }

  return current.map((event: CalendarEvent) =>
    event.id === eventId ? { ...event, waitingAt } : event
  )
}

export function useEvents(range: { from: Date; to: Date }) {
  const queryClient = useQueryClient()
  const isRealtimeConnected = useRealtimeConnected()
  const from = range.from.toISOString()
  const to = range.to.toISOString()

  // Goes through the shared scheduler so the realtime echo of this very write
  // lands in the same refetch round instead of starting a second one.
  function invalidateEvents() {
    scheduleInvalidation(queryClient, [eventsKeys.all])
  }

  function invalidateEventsAndTransactions() {
    scheduleInvalidation(queryClient, [
      eventsKeys.all,
      transactionsKeys.all,
      paymentsKeys.all,
    ])
  }

  const {
    data: events,
    isLoading: isLoadingEvents,
    isFetching: isFetchingEvents,
    error: errorEvents,
    refetch: refetchEvents,
  } = useQuery({
    queryKey: eventsKeys.list({ from, to }),
    queryFn: async () => {
      const response = await getEvents({
        from: new Date(from),
        to: new Date(to),
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data.map(reviveCalendarEvent)
    },
    // The stream already says when the agenda moved; polling is the fallback
    // for a dropped connection.
    refetchInterval: isRealtimeConnected ? false : EVENTS_REFETCH_INTERVAL_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  })

  const {
    data: permissions,
    isLoading: isLoadingPermissions,
    isFetching: isFetchingPermissions,
    error: errorPermissions,
    refetch: refetchPermissions,
  } = useQuery({
    queryKey: eventsKeys.permissions,
    queryFn: async () => {
      const response = await getEventPermissions()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })

  const createEventMutation = useMutation({
    mutationFn: async (input: CreateEventInput) => {
      const response = await createEvent(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return reviveCalendarEvent(response.data)
    },
    onSuccess: invalidateEvents,
  })

  const updateEventMutation = useMutation({
    mutationFn: async (input: UpdateEventInput) => {
      const response = await updateEvent(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return reviveCalendarEvent(response.data)
    },
    onSuccess: invalidateEventsAndTransactions,
  })

  const deleteEventMutation = useMutation({
    mutationFn: async (eventId: string) => {
      const response = await deleteEvent({ id: eventId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateEventsAndTransactions,
  })

  const setEventWaitingMutation = useMutation({
    mutationFn: async (input: SetEventWaitingInput) => {
      const response = await setEventWaiting(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return reviveCalendarEvent(response.data)
    },
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: eventsKeys.all })

      const previous = queryClient.getQueriesData({ queryKey: eventsKeys.all })
      const waitingAt = input.waiting ? new Date() : undefined

      queryClient.setQueriesData({ queryKey: eventsKeys.all }, (current) =>
        patchEventWaiting(current, input.id, waitingAt)
      )

      return { previous }
    },
    onError: (_error, _input, context) => {
      context?.previous.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data)
      })
    },
    onSettled: () => {
      void invalidateEvents()
    },
  })

  const setEventConfirmedMutation = useMutation({
    mutationFn: async (input: SetEventConfirmedInput) => {
      const response = await setEventConfirmed(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return reviveCalendarEvent(response.data)
    },
    onSuccess: invalidateEvents,
  })

  const setEventCanceledMutation = useMutation({
    mutationFn: async (input: SetEventCanceledInput) => {
      const response = await setEventCanceled(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return reviveCalendarEvent(response.data)
    },
    onSuccess: invalidateEventsAndTransactions,
  })

  const createEventPaymentMutation = useMutation({
    mutationFn: async (input: CreateEventPaymentInput) => {
      const response = await createEventPayment(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return reviveCalendarEvent(response.data)
    },
    onSuccess: invalidateEventsAndTransactions,
  })

  const deleteEventPaymentMutation = useMutation({
    mutationFn: async (input: DeleteEventPaymentInput) => {
      const response = await deleteEventPayment(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateEventsAndTransactions,
  })

  const createEventInstallmentsMutation = useMutation({
    mutationFn: async (input: CreateEventInstallmentsInput) => {
      const response = await createEventInstallments(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateEventsAndTransactions,
  })

  const createEventPendingPaymentMutation = useMutation({
    mutationFn: async (input: CreateEventPendingPaymentInput) => {
      const response = await createEventPendingPayment(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateEventsAndTransactions,
  })

  const createEventSeriesMutation = useMutation({
    mutationFn: async (input: CreateEventSeriesInput) => {
      const response = await createEventSeries(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateEventsAndTransactions,
  })

  const updateEventSeriesMutation = useMutation({
    mutationFn: async (input: UpdateEventSeriesInput) => {
      const response = await updateEventSeries(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateEventsAndTransactions,
  })

  const deleteEventSeriesMutation = useMutation({
    mutationFn: async (input: DeleteEventSeriesInput) => {
      const response = await deleteEventSeries(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateEventsAndTransactions,
  })

  const deleteEventInstallmentsMutation = useMutation({
    mutationFn: async (input: DeleteEventInstallmentsInput) => {
      const response = await deleteEventInstallments(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateEventsAndTransactions,
  })

  return {
    events: events ?? [],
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
    setEventConfirmedMutation,
    setEventCanceledMutation,
    createEventPaymentMutation,
    deleteEventPaymentMutation,
    createEventInstallmentsMutation,
    createEventPendingPaymentMutation,
    deleteEventInstallmentsMutation,
    createEventSeriesMutation,
    updateEventSeriesMutation,
    deleteEventSeriesMutation,
  }
}

/** The sessions of the package an event belongs to, for the scope step. */
export function useEventSeriesSessions(eventId: string | null) {
  return useQuery({
    queryKey: eventsKeys.seriesSessions(eventId ?? ""),
    enabled: eventId !== null,
    queryFn: async (): Promise<SeriesSessionSummary[]> => {
      const response = await getEventSeriesSessions({ id: eventId! })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data.map((session) => ({
        ...session,
        start: new Date(session.start),
        end: new Date(session.end),
      }))
    },
  })
}
