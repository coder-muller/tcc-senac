"use client"

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"

import type { CalendarEvent } from "@/lib/calendar"
import { deleteEvent } from "@/server/events/delete-event"
import type { EventCursor } from "@/server/events/event-schema"
import {
  getCustomerPastEvents,
  getCustomerUpcomingEvents,
} from "@/server/events/get-customer-events"
import { getEventPermissions } from "@/server/events/get-event-permissions"
import { setEventCanceled } from "@/server/events/set-event-canceled"

import { eventsKeys } from "./use-events"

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

function reviveCursor(cursor: EventCursor | null): EventCursor | null {
  if (!cursor) return null

  return {
    id: cursor.id,
    start: new Date(cursor.start),
    cutoff: new Date(cursor.cutoff),
  }
}

export function useCustomerAgenda(customerId: string, enabled: boolean) {
  const queryClient = useQueryClient()

  const upcomingQuery = useInfiniteQuery({
    queryKey: eventsKeys.customerUpcoming(customerId),
    queryFn: async ({ pageParam }) => {
      const response = await getCustomerUpcomingEvents(
        pageParam ? { customerId, cursor: pageParam } : { customerId }
      )

      if ("error" in response) {
        throw new Error(response.error)
      }

      return {
        data: response.data.map(reviveCalendarEvent),
        nextCursor: reviveCursor(response.nextCursor),
      }
    },
    initialPageParam: undefined as EventCursor | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled,
    staleTime: AGENDA_STALE_TIME_MS,
  })

  const pastQuery = useInfiniteQuery({
    queryKey: eventsKeys.customerPast(customerId),
    queryFn: async ({ pageParam }) => {
      const response = await getCustomerPastEvents(
        pageParam ? { customerId, cursor: pageParam } : { customerId }
      )

      if ("error" in response) {
        throw new Error(response.error)
      }

      return {
        data: response.data.map(reviveCalendarEvent),
        nextCursor: reviveCursor(response.nextCursor),
      }
    },
    initialPageParam: undefined as EventCursor | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled,
    staleTime: AGENDA_STALE_TIME_MS,
  })

  const { data: permissions, error: errorPermissions } = useQuery({
    queryKey: eventsKeys.permissions,
    queryFn: async () => {
      const response = await getEventPermissions()

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    enabled,
  })

  function invalidateEvents() {
    void queryClient.invalidateQueries({ queryKey: eventsKeys.all })
  }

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

  const upcoming = upcomingQuery.data?.pages.flatMap((page) => page.data) ?? []
  const past = pastQuery.data?.pages.flatMap((page) => page.data) ?? []

  return {
    upcoming,
    isLoadingUpcoming: upcomingQuery.isLoading,
    errorUpcoming: upcomingQuery.error,
    refetchUpcoming: upcomingQuery.refetch,
    hasMoreUpcoming: upcomingQuery.hasNextPage ?? false,
    isFetchingMoreUpcoming: upcomingQuery.isFetchingNextPage,
    fetchMoreUpcoming: upcomingQuery.fetchNextPage,
    past,
    isLoadingPast: pastQuery.isLoading,
    errorPast: pastQuery.error,
    refetchPast: pastQuery.refetch,
    hasMorePast: pastQuery.hasNextPage ?? false,
    isFetchingMorePast: pastQuery.isFetchingNextPage,
    fetchMorePast: pastQuery.fetchNextPage,
    permissions: {
      canUpdate: permissions?.canUpdate ?? false,
      canDelete: permissions?.canDelete ?? false,
    },
    errorPermissions,
    restoreMutation,
    deleteMutation,
  }
}
