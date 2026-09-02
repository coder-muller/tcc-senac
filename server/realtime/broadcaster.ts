import { REALTIME_MAX_SUBSCRIBERS, type RealtimeMessage } from "@/lib/realtime"

export type RealtimeSubscriber = (message: RealtimeMessage) => void

type Broadcaster = {
  /** organizationId -> open streams for that organization */
  rooms: Map<string, Set<RealtimeSubscriber>>
  count: number
}

const globalRef = globalThis as typeof globalThis & {
  __momentRealtime?: Broadcaster
}

/**
 * The app runs as a single Node process, so the registry lives in memory.
 * It hangs off globalThis because dev HMR re-evaluates this module and would
 * otherwise strand the streams held by the previous copy.
 */
function getBroadcaster(): Broadcaster {
  globalRef.__momentRealtime ??= { rooms: new Map(), count: 0 }

  return globalRef.__momentRealtime
}

/**
 * The ceiling is process-wide rather than per organization. On a single
 * container serving small tenants that is enough; the cost of hitting it is a
 * tab falling back to polling, which is where it started.
 */
export function isAtSubscriberCapacity(): boolean {
  return getBroadcaster().count >= REALTIME_MAX_SUBSCRIBERS
}

/**
 * Returns an unsubscribe function, or null when the process is already holding
 * as many streams as it will.
 */
export function subscribeToOrganization(
  organizationId: string,
  subscriber: RealtimeSubscriber
): (() => void) | null {
  const broadcaster = getBroadcaster()

  if (isAtSubscriberCapacity()) {
    return null
  }

  let room = broadcaster.rooms.get(organizationId)

  if (!room) {
    room = new Set()
    broadcaster.rooms.set(organizationId, room)
  }

  room.add(subscriber)
  broadcaster.count += 1

  let released = false

  return () => {
    if (released) {
      return
    }

    released = true

    const current = broadcaster.rooms.get(organizationId)

    if (!current?.delete(subscriber)) {
      return
    }

    broadcaster.count -= 1

    if (current.size === 0) {
      broadcaster.rooms.delete(organizationId)
    }
  }
}

export function broadcastToOrganization(
  organizationId: string,
  message: RealtimeMessage
): void {
  const room = getBroadcaster().rooms.get(organizationId)

  if (!room) {
    return
  }

  for (const subscriber of room) {
    try {
      subscriber(message)
    } catch {
      // A closed stream is dropped by its own cleanup; never fail the caller.
    }
  }
}
