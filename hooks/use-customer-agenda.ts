"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { CalendarEvent } from "@/lib/calendar"
import { deleteEvent } from "@/server/events/delete-event"
import {
  customerAgendaFilters,
  customerAgendaSorts,
} from "@/server/events/event-schema"
import { createEventSeries } from "@/server/events/create-event-series"
import { getCustomerEvents } from "@/server/events/get-customer-events"
import type { CreateEventSeriesInput } from "@/server/events/series-schema"
import { getEventPermissions } from "@/server/events/get-event-permissions"
import { setEventCanceled } from "@/server/events/set-event-canceled"

import { LIST_PAGE_SIZE, nextPageFromTotal } from "@/lib/list-page"
import { useRowMotion } from "@/components/protected/list/use-row-motion"

import { useInfiniteList } from "./use-infinite-list"
import { paymentsKeys } from "./use-customer-payments"
import { eventsKeys } from "./use-events"
import { transactionsKeys } from "./use-transactions"
import { useListSearchParams } from "./use-list-search-params"

type AgendaPage = {
  data: CalendarEvent[]
  total: number
  page: number
  limit: number
}

// Module-level, so the flattened rows stay memoized across renders.
const selectEvents = (page: AgendaPage) => page.data
const getEventId = (event: CalendarEvent) => event.id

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
    defaultFilter: "all",
    sorts: customerAgendaSorts,
    defaultSort: "date",
  })
  const { search, filter, sort } = list
  // The filters of the list: motion and the page's selection start over when
  // it changes.
  const listKey = JSON.stringify([search, filter, sort])

  const { query, rows, total } = useInfiniteList({
    queryKey: [
      "events",
      "customer",
      customerId,
      "agenda",
      { search, filter, sort },
    ],
    fetchPage: async (page): Promise<AgendaPage | { error: string }> => {
      const response = await getCustomerEvents({
        customerId,
        filter,
        sort,
        search: search || undefined,
        page,
        limit: LIST_PAGE_SIZE,
      })

      if ("error" in response) return response

      return {
        data: response.data.map(reviveCalendarEvent),
        total: response.total,
        page,
        limit: LIST_PAGE_SIZE,
      }
    },
    getNextPageParam: nextPageFromTotal,
    select: selectEvents,
    getId: getEventId,
  })

  const motion = useRowMotion(rows, getEventId, listKey)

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
    onSuccess: (_data, eventId) => {
      // Collapse the row, then refresh so the data drops it.
      motion.exit([eventId])
      invalidateEvents()
    },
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

        // Row by row, so a failure halfway collapses only what is gone.
        motion.exit([eventId])
      }
    },
    onSettled: invalidateEvents,
  })

  return {
    ...list,
    events: motion.rows,
    motion,
    query,
    listKey,
    total: total ?? 0,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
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
