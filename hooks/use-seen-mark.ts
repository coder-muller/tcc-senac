"use client"

import { useSyncExternalStore } from "react"

const listeners = new Set<() => void>()

/** Other tabs announce their marks through `storage`, so one dismissal does. */
function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener("storage", listener)

  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

/**
 * A blocked storage reads as seen: showing a dialog on every single load would
 * be worse than never showing it at all.
 */
function readSeen(key: string, version: string | undefined) {
  try {
    const stored = window.localStorage.getItem(key)

    return version === undefined ? stored !== null : stored === version
  } catch {
    return true
  }
}

/** The server cannot know what this browser has seen, so it renders nothing. */
function readSeenOnServer() {
  return true
}

/**
 * Remembers, per browser, that something was seen. Without a version any mark
 * counts; with one, only that exact version does, so bumping it shows the
 * thing again.
 */
export function useSeenMark(key: string, version?: string) {
  const seen = useSyncExternalStore(
    subscribe,
    () => readSeen(key, version),
    readSeenOnServer
  )

  function markSeen() {
    try {
      window.localStorage.setItem(key, version ?? new Date().toISOString())
    } catch {
      // It simply shows up again on the next visit.
    }

    for (const listener of listeners) {
      listener()
    }
  }

  return { seen, markSeen }
}
