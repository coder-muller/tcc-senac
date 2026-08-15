"use client"

import { useMemo, useSyncExternalStore } from "react"
import { addDays, startOfDay } from "date-fns"

import { getHistoryDateBounds } from "@/lib/customers/history"
import { parseDateValue, toDateValue } from "@/lib/formatters"

function subscribe(onStoreChange: () => void) {
  function refresh() {
    onStoreChange()
  }

  function scheduleMidnightRefresh() {
    const delay = Math.max(
      0,
      addDays(startOfDay(new Date()), 1).getTime() - Date.now() + 50
    )

    return window.setTimeout(() => {
      refresh()
      timeoutId = scheduleMidnightRefresh()
    }, delay)
  }

  let timeoutId = scheduleMidnightRefresh()

  function handleFocusOrVisibility() {
    refresh()
    window.clearTimeout(timeoutId)
    timeoutId = scheduleMidnightRefresh()
  }

  window.addEventListener("focus", handleFocusOrVisibility)
  document.addEventListener("visibilitychange", handleFocusOrVisibility)

  return () => {
    window.clearTimeout(timeoutId)
    window.removeEventListener("focus", handleFocusOrVisibility)
    document.removeEventListener("visibilitychange", handleFocusOrVisibility)
  }
}

function getSnapshot() {
  return toDateValue(new Date())
}

function getServerSnapshot() {
  return ""
}

export function useHistoryDateBounds() {
  const dateKey = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  )

  return useMemo(() => {
    const now = parseDateValue(dateKey) ?? new Date()
    return getHistoryDateBounds(now)
  }, [dateKey])
}
