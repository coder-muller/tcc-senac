"use client"

import { createContext, use, useEffect, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"

import {
  REALTIME_STREAM_MAX_AGE_MS,
  REALTIME_STREAM_PATH,
  realtimeTopics,
  type RealtimeMessage,
  type RealtimeTopic,
} from "@/lib/realtime"
import { scheduleInvalidation } from "@/hooks/realtime-invalidation"
import { paymentsKeys } from "@/hooks/use-customer-payments"
import { eventsKeys } from "@/hooks/use-events"
import { transactionsKeys } from "@/hooks/use-transactions"

const topicQueryKeys: Record<RealtimeTopic, readonly (readonly unknown[])[]> = {
  events: [eventsKeys.all],
  // Money moving restates the finances list and the customer payment panels
  // alike, the same blast radius `useCustomerPayments` invalidates locally.
  transactions: [transactionsKeys.all, paymentsKeys.all],
}

const RealtimeContext = createContext(false)

/** True while the browser is holding an open stream. */
export function useRealtimeConnected(): boolean {
  return use(RealtimeContext)
}

function isRealtimeTopic(value: unknown): value is RealtimeTopic {
  return realtimeTopics.includes(value as RealtimeTopic)
}

function parseMessage(data: string): RealtimeTopic[] {
  try {
    const parsed = JSON.parse(data) as RealtimeMessage

    return Array.isArray(parsed.topics)
      ? parsed.topics.filter(isRealtimeTopic)
      : []
  } catch {
    return []
  }
}

/** Lead time for swapping to a fresh stream before the server closes this one. */
const ROTATION_LEAD_MS = 30_000
const ROTATION_JITTER_MS = 60_000

export function RealtimeProvider({
  organizationId,
  children,
}: {
  organizationId: string
  children: React.ReactNode
}) {
  const queryClient = useQueryClient()
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    // The organization rides in the query string so switching orgs opens a
    // new stream; the server still reads it from the session.
    const url = `${REALTIME_STREAM_PATH}?organization=${encodeURIComponent(organizationId)}`
    let current: EventSource | null = null
    let next: EventSource | null = null
    let rotation: ReturnType<typeof setTimeout> | null = null
    let disposed = false
    // Set when the stream broke on its own; the time offline is unknown, so
    // signals may have been missed and the next open must refetch.
    let needsResync = false

    function invalidateTopics(topics: RealtimeTopic[]) {
      scheduleInvalidation(
        queryClient,
        topics.flatMap((topic) => topicQueryKeys[topic])
      )
    }

    function bind(source: EventSource) {
      source.addEventListener("change", (message) => {
        invalidateTopics(parseMessage(message.data))
      })

      source.addEventListener("open", () => {
        if (disposed) {
          return
        }

        if (source === next) {
          // The replacement is up while the old stream is still listening, so
          // nothing was missed in between: swap without any refetch.
          const previous = current

          current = next
          next = null
          previous?.close()
        }

        // The age clock restarts with every fresh connection, native
        // reconnects included.
        if (source === current) {
          armRotation()
        }

        setIsConnected(true)

        if (needsResync) {
          needsResync = false
          invalidateTopics([...realtimeTopics])
        }
      })

      source.addEventListener("error", () => {
        if (source === next) {
          // The old stream is still serving; it will fall back to the native
          // reconnect (and the resync below) when the server closes it.
          source.close()
          next = null

          return
        }

        if (source === current) {
          setIsConnected(false)
          needsResync = true
        }
      })
    }

    // The server ends every stream at its max age so authorization is checked
    // again. Opening the successor first keeps that re-check and removes the
    // blind gap a close-then-reconnect would leave, so a scheduled renewal
    // costs no refetch.
    function armRotation() {
      if (rotation) {
        clearTimeout(rotation)
      }

      rotation = setTimeout(
        () => {
          rotation = null

          if (disposed) {
            return
          }

          if (current?.readyState !== EventSource.OPEN) {
            // Already reconnecting on its own; its open re-arms this and
            // resyncs.
            return
          }

          next = new EventSource(url)
          bind(next)
        },
        // Jittered, so tabs that connected together (after a deploy) do not
        // all hold two streams at the same moment near the subscriber cap.
        Math.max(
          REALTIME_STREAM_MAX_AGE_MS -
            ROTATION_LEAD_MS -
            Math.random() * ROTATION_JITTER_MS,
          1_000
        )
      )
    }

    current = new EventSource(url)
    bind(current)

    return () => {
      disposed = true
      current?.close()
      next?.close()
      setIsConnected(false)

      if (rotation) {
        clearTimeout(rotation)
      }
    }
  }, [organizationId, queryClient])

  return <RealtimeContext value={isConnected}>{children}</RealtimeContext>
}
