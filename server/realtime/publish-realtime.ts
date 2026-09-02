import type { RealtimeTopic } from "@/lib/realtime"

import { broadcastToOrganization } from "./broadcaster"

export type PublishRealtimeInput = {
  organizationId: string
  topics: RealtimeTopic[]
}

/**
 * Call this after the write commits. Like the audit log, it is best-effort:
 * the mutation already succeeded and a failed broadcast only costs freshness,
 * which the polling fallback recovers.
 */
export function publishRealtime(input: PublishRealtimeInput): void {
  if (input.topics.length === 0) {
    return
  }

  try {
    broadcastToOrganization(input.organizationId, {
      topics: input.topics,
      at: Date.now(),
    })
  } catch {
    // Domain mutation already succeeded; realtime is best-effort.
  }
}
