"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { CalendarEvent } from "@/lib/calendar"
import { createEvent } from "@/server/events/create-event"
import { deleteEvent } from "@/server/events/delete-event"
import type {
  CreateEventInput,
  UpdateEventInput,
} from "@/server/events/event-schema"
import { getEventPermissions } from "@/server/events/get-event-permissions"
import { getEvents } from "@/server/events/get-events"
import { updateEvent } from "@/server/events/update-event"

export const eventsKeys = {
  all: ["events"] as const,
  list: (params: { from: string; to: string }) => ["events", params] as const,
  permissions: ["events", "permissions"] as const,
}

function reviveCalendarEvent(event: CalendarEvent): CalendarEvent {
  return {
    ...event,
    start: new Date(event.start),
    end: new Date(event.end),
  }
}

export function useEvents(range: { from: Date; to: Date }) {
  const queryClient = useQueryClient()
  const from = range.from.toISOString()
  const to = range.to.toISOString()

  function invalidateEvents() {
    queryClient.invalidateQueries({ queryKey: eventsKeys.all })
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
  })

  const { data: permissions, isLoading: isLoadingPermissions } = useQuery({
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
    onSuccess: invalidateEvents,
  })

  const deleteEventMutation = useMutation({
    mutationFn: async (eventId: string) => {
      const response = await deleteEvent({ id: eventId })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data
    },
    onSuccess: invalidateEvents,
  })

  return {
    events: events ?? [],
    isLoadingEvents,
    isFetchingEvents,
    errorEvents,
    refetchEvents,
    permissions,
    isLoadingPermissions,
    createEventMutation,
    updateEventMutation,
    deleteEventMutation,
  }
}
