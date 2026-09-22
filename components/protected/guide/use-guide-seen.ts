"use client"

import { useSyncExternalStore } from "react"

const SEEN_KEY = "moment:welcome-guide"

const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

/**
 * A blocked storage reads as seen: showing the guide on every single load
 * would be worse than never showing it at all.
 */
function readSeen() {
  try {
    return window.localStorage.getItem(SEEN_KEY) !== null
  } catch {
    return true
  }
}

/** The server cannot know what this browser has seen, so it renders nothing. */
function readSeenOnServer() {
  return true
}

export function useGuideSeen() {
  const seen = useSyncExternalStore(subscribe, readSeen, readSeenOnServer)

  function markSeen() {
    try {
      window.localStorage.setItem(SEEN_KEY, new Date().toISOString())
    } catch {
      // The guide simply shows up again on the next visit.
    }

    for (const listener of listeners) {
      listener()
    }
  }

  return { seen, markSeen }
}
