"use client"

import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"

import {
  buildConfirmationLink,
  buildConfirmationMessage,
  buildWhatsAppHref,
  toWhatsAppNumber,
} from "@/lib/confirmations"
import { eventsKeys } from "@/hooks/use-events"
import { getDayConfirmations } from "@/server/confirmations/get-day-confirmations"

export type ConfirmationRow = {
  eventId: string
  customerName: string
  phone: string | null
  start: Date
  allDay: boolean
  confirmedAt: Date | null
  /** Over already: the public link would only answer "já passou". */
  ended: boolean
  whatsAppHref: string | null
}

export function useDayConfirmations(
  day: { from: Date; to: Date },
  enabled: boolean
) {
  const from = day.from.toISOString()
  const to = day.to.toISOString()

  // Keyed under the events prefix so confirming anywhere refreshes the list.
  const { data } = useQuery({
    queryKey: [...eventsKeys.all, "confirmations", from, to] as const,
    enabled,
    queryFn: async () => {
      const response = await getDayConfirmations({
        from: new Date(from),
        to: new Date(to),
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      return response.data.map((row) => ({
        ...row,
        start: new Date(row.start),
        end: new Date(row.end),
        confirmedAt: row.confirmedAt ? new Date(row.confirmedAt) : null,
      }))
    },
  })

  return useMemo<ConfirmationRow[]>(() => {
    if (!data) return []

    // The link points back at whichever host the user is on, so a preview
    // deploy never sends a client to production and back.
    const origin = typeof window === "undefined" ? "" : window.location.origin
    const now = new Date()

    return data.map((row) => {
      const ended = row.end < now
      const number = toWhatsAppNumber(row.customerPhone)
      const message =
        number && !ended
          ? buildConfirmationMessage({
              eventId: row.eventId,
              customerName: row.customerName,
              start: row.start,
              allDay: row.allDay,
              link: buildConfirmationLink(origin, row.confirmationToken),
            })
          : null

      return {
        eventId: row.eventId,
        customerName: row.customerName,
        phone: row.customerPhone,
        start: row.start,
        allDay: row.allDay,
        confirmedAt: row.confirmedAt,
        ended,
        whatsAppHref:
          number && message ? buildWhatsAppHref(number, message) : null,
      }
    })
  }, [data])
}
