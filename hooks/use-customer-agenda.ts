"use client"

import { useInfiniteQuery } from "@tanstack/react-query"

import type { CalendarEvent } from "@/lib/calendar"
import {
  getCustomerPastEvents,
  getCustomerUpcomingEvents,
} from "@/server/events/get-customer-events"
import type { EventCursor } from "@/server/events/event-schema"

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
  }
}
