"use client"

import { useSyncExternalStore } from "react"

const INTERVAL_MS = 30_000

let currentNow: Date | null = null
const listeners = new Set<() => void>()
let intervalId: number | null = null

function emit() {
  currentNow = new Date()
  listeners.forEach((listener) => listener())
}

function subscribe(onStoreChange: () => void) {
  listeners.add(onStoreChange)

  if (intervalId === null) {
    currentNow = new Date()
    intervalId = window.setInterval(emit, INTERVAL_MS)
  }

  return () => {
    listeners.delete(onStoreChange)

    if (listeners.size === 0 && intervalId !== null) {
      window.clearInterval(intervalId)
      intervalId = null
      currentNow = null
    }
  }
}

function getSnapshot() {
  return currentNow
}

function getServerSnapshot() {
  return null
}

export function useCalendarNow() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
