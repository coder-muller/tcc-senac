import type { QueryClient, QueryKey } from "@tanstack/react-query"

import { REALTIME_COALESCE_MS } from "@/lib/realtime"

type Batch = { keys: Map<string, QueryKey> }

const batches = new WeakMap<QueryClient, Batch>()

function flush(queryClient: QueryClient) {
  const batch = batches.get(queryClient)

  batches.delete(queryClient)

  if (!batch) {
    return
  }

  // A hidden tab only marks its queries stale; `refetchOnWindowFocus` picks
  // them up when the tab comes back, so nothing refetches for pixels nobody
  // is looking at.
  const refetchType = document.hidden ? "none" : undefined

  for (const queryKey of batch.keys.values()) {
    void queryClient.invalidateQueries({ queryKey, refetchType })
  }
}

/**
 * The one door every "this data moved" signal goes through — a local mutation
 * that just succeeded and a realtime message about the same write alike.
 * Signals arriving within the coalescing window share one refetch round, which
 * starts `REALTIME_COALESCE_MS` after the first of them; every write behind
 * those signals has already committed, so that round reads it. A signal that
 * arrives after the round started opens a new one.
 */
export function scheduleInvalidation(
  queryClient: QueryClient,
  queryKeys: readonly QueryKey[]
) {
  let batch = batches.get(queryClient)

  if (!batch) {
    batch = { keys: new Map() }
    batches.set(queryClient, batch)
    setTimeout(() => flush(queryClient), REALTIME_COALESCE_MS)
  }

  for (const queryKey of queryKeys) {
    batch.keys.set(JSON.stringify(queryKey), queryKey)
  }
}
