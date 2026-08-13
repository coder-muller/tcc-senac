"use client"

import { useMemo } from "react"
import { useInfiniteQuery, useQuery } from "@tanstack/react-query"

import type { CalendarEvent } from "@/lib/calendar"
import { getClientTimeZone } from "@/lib/customers/agenda"
import {
  getCustomerMonthEvents,
  getCustomerPastMonths,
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
  }
}

function reviveCursor(cursor: EventCursor | null): EventCursor | null {
  if (!cursor) return null

  return {
    id: cursor.id,
    start: new Date(cursor.start),
  }
}

export function useCustomerAgenda(customerId: string, enabled: boolean) {
  const timeZone = useMemo(() => getClientTimeZone(), [])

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

  const pastMonthsQuery = useQuery({
    queryKey: eventsKeys.customerPastMonths(customerId, timeZone),
    queryFn: async () => {
      const response = await getCustomerPastMonths({ customerId, timeZone })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    enabled,
    staleTime: AGENDA_STALE_TIME_MS,
  })

  const upcoming = upcomingQuery.data?.pages.flatMap((page) => page.data) ?? []

  return {
    timeZone,
    upcoming,
    isLoadingUpcoming: upcomingQuery.isLoading,
    isFetchingUpcoming: upcomingQuery.isFetching,
    errorUpcoming: upcomingQuery.error,
    refetchUpcoming: upcomingQuery.refetch,
    hasMoreUpcoming: upcomingQuery.hasNextPage ?? false,
    isFetchingMoreUpcoming: upcomingQuery.isFetchingNextPage,
    fetchMoreUpcoming: upcomingQuery.fetchNextPage,
    pastMonths: pastMonthsQuery.data ?? [],
    isLoadingPastMonths: pastMonthsQuery.isLoading,
    errorPastMonths: pastMonthsQuery.error,
    refetchPastMonths: pastMonthsQuery.refetch,
  }
}

export function useCustomerMonthEvents(
  customerId: string,
  month: string,
  timeZone: string,
  enabled: boolean
) {
  return useQuery({
    queryKey: eventsKeys.customerMonth(customerId, month, timeZone),
    queryFn: async () => {
      const response = await getCustomerMonthEvents({
        customerId,
        month,
        timeZone,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data.map(reviveCalendarEvent)
    },
    enabled,
    staleTime: AGENDA_STALE_TIME_MS,
  })
}
