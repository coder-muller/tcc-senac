"use client"

import { useEffect } from "react"
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"

import type { CalendarEvent } from "@/lib/calendar"
import { deleteEvent } from "@/server/events/delete-event"
import {
  CUSTOMER_AGENDA_PAGE_SIZE,
  customerAgendaFilters,
  customerAgendaSorts,
} from "@/server/events/event-schema"
import { createEventSeries } from "@/server/events/create-event-series"
import { getCustomerEvents } from "@/server/events/get-customer-events"
import type { CreateEventSeriesInput } from "@/server/events/series-schema"
import { getEventPermissions } from "@/server/events/get-event-permissions"
import { setEventCanceled } from "@/server/events/set-event-canceled"

import { paymentsKeys } from "./use-customer-payments"
import { eventsKeys } from "./use-events"
import { transactionsKeys } from "./use-transactions"
import { useListSearchParams } from "./use-list-search-params"

const AGENDA_STALE_TIME_MS = 30_000

function reviveCalendarEvent(event: CalendarEvent): CalendarEvent {
  return {
    ...event,
    start: new Date(event.start),
    end: new Date(event.end),
    waitingAt: event.waitingAt ? new Date(event.waitingAt) : undefined,
    canceledAt: event.canceledAt ? new Date(event.canceledAt) : undefined,
  }
}

export function useCustomerAgenda(customerId: string) {
  const queryClient = useQueryClient()
  const list = useListSearchParams({
    filters: customerAgendaFilters,
    defaultFilter: "upcoming",
    sorts: customerAgendaSorts,
    defaultSort: "date",
  })
  const { search, filter, sort, page } = list
  const limit = CUSTOMER_AGENDA_PAGE_SIZE

  const query = useQuery({
    queryKey: eventsKeys.customerAgenda(customerId, {
      search,
      filter,
      sort,
      page,
    }),
    queryFn: async () => {
      const response = await getCustomerEvents({
        customerId,
        filter,
        sort,
        search: search || undefined,
        page,
        limit,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return {
        data: response.data.map(reviveCalendarEvent),
        total: response.total,
      }
    },
    placeholderData: keepPreviousData,
    staleTime: AGENDA_STALE_TIME_MS,
  })

  const total = query.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const isPageOutOfRange =
    query.data != null && !query.isPlaceholderData && page > totalPages

  useEffect(() => {
    if (!isPageOutOfRange) return
    list.clampPage(totalPages)
    // clampPage is derived from the current URL; omit to avoid loops.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clamp only when the range changes
  }, [isPageOutOfRange, totalPages])

  const { data: permissions, error: errorPermissions } = useQuery({
    queryKey: eventsKeys.permissions,
    queryFn: async () => {
      const response = await getEventPermissions()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
  })

  // An event takes its installments and their transactions with it, so the
  // payments section has to hear about it too.
  function invalidateEvents() {
    void queryClient.invalidateQueries({ queryKey: eventsKeys.all })
    void queryClient.invalidateQueries({ queryKey: paymentsKeys.all })
    void queryClient.invalidateQueries({ queryKey: transactionsKeys.all })
  }

  const createSeriesMutation = useMutation({
    mutationFn: async (input: CreateEventSeriesInput) => {
      const response = await createEventSeries(input)

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateEvents,
  })

  const restoreMutation = useMutation({
    mutationFn: async (eventId: string) => {
      const response = await setEventCanceled({ id: eventId, canceled: false })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return reviveCalendarEvent(response.data)
    },
    onSuccess: invalidateEvents,
  })

  const deleteMutation = useMutation({
    mutationFn: async (eventId: string) => {
      const response = await deleteEvent({ id: eventId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateEvents,
  })

  /** Each event goes through the same action, one after the other, so a
   * failure halfway leaves the rest untouched and reported. */
  const deleteManyMutation = useMutation({
    mutationFn: async (eventIds: string[]) => {
      for (const eventId of eventIds) {
        const response = await deleteEvent({ id: eventId })

        if ("error" in response) {
          throw new Error(response.error)
        }
      }
    },
    onSettled: invalidateEvents,
  })

  return {
    ...list,
    events: query.data?.data,
    total,
    limit,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isPlaceholder: query.isPlaceholderData,
    error: query.error,
    refetch: () => void query.refetch(),
    permissions: {
      canCreate: permissions?.canCreate ?? false,
      canUpdate: permissions?.canUpdate ?? false,
      canDelete: permissions?.canDelete ?? false,
      sessionsEnabled: permissions?.sessionsEnabled ?? false,
    },
    errorPermissions,
    createSeriesMutation,
    restoreMutation,
    deleteMutation,
    deleteManyMutation,
  }
}
