"use client"

import { createContext, use, useEffect, useRef, useState } from "react"
import { useQueryClient, type QueryClient } from "@tanstack/react-query"

import {
  REALTIME_COALESCE_MS,
  REALTIME_STREAM_PATH,
  realtimeTopics,
  type RealtimeMessage,
  type RealtimeTopic,
} from "@/lib/realtime"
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

function invalidateTopics(
  queryClient: QueryClient,
  topics: Iterable<RealtimeTopic>
) {
  // A hidden tab only marks its queries stale; `refetchOnWindowFocus` picks
  // them up when the tab comes back, so nothing refetches for pixels nobody
  // is looking at.
  const refetchType = document.hidden ? "none" : undefined

  for (const topic of topics) {
    for (const queryKey of topicQueryKeys[topic]) {
      void queryClient.invalidateQueries({ queryKey, refetchType })
    }
  }
}

export function RealtimeProvider({
  organizationId,
  children,
}: {
  organizationId: string
  children: React.ReactNode
}) {
  const queryClient = useQueryClient()
  const [isConnected, setIsConnected] = useState(false)
  const pendingRef = useRef(new Set<RealtimeTopic>())
  const flushRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const pending = pendingRef.current
    // The organization rides in the query string so switching orgs opens a
    // new stream; the server still reads it from the session.
    const source = new EventSource(
      `${REALTIME_STREAM_PATH}?organization=${encodeURIComponent(organizationId)}`
    )
    let hasConnected = false

    function flush() {
      flushRef.current = null

      if (pending.size === 0) {
        return
      }

      const topics = [...pending]
      pending.clear()
      invalidateTopics(queryClient, topics)
    }

    function schedule(topics: RealtimeTopic[]) {
      for (const topic of topics) {
        pending.add(topic)
      }

      if (pending.size === 0 || flushRef.current) {
        return
      }

      flushRef.current = setTimeout(flush, REALTIME_COALESCE_MS)
    }

    source.addEventListener("change", (message) => {
      schedule(parseMessage(message.data))
    })

    source.addEventListener("open", () => {
      setIsConnected(true)

      // A reconnect may have missed signals — and the scheduled close at the
      // stream's max age lands here too, which makes this a slow safety net.
      if (hasConnected) {
        schedule([...realtimeTopics])
      }

      hasConnected = true
    })

    source.addEventListener("error", () => {
      setIsConnected(false)
    })

    return () => {
      source.close()
      setIsConnected(false)

      if (flushRef.current) {
        clearTimeout(flushRef.current)
        flushRef.current = null
      }

      pending.clear()
    }
  }, [organizationId, queryClient])

  return <RealtimeContext value={isConnected}>{children}</RealtimeContext>
}
