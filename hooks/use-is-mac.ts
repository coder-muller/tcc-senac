"use client"

import { useSyncExternalStore } from "react"

function subscribe() {
  return () => {}
}

function getSnapshot() {
  const userAgentData = navigator as Navigator & {
    userAgentData?: { platform?: string }
  }

  const platform = userAgentData.userAgentData?.platform ?? navigator.platform

  return /mac/i.test(platform)
}

export function useIsMac() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}

export function useHasHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
}
