"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"

import { canonicalAmountToCents, formatBRL } from "@/lib/formatters"

const DURATION_MS = 500

function subscribeReducedMotion(onStoreChange: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)")
  media.addEventListener("change", onStoreChange)
  return () => media.removeEventListener("change", onStoreChange)
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function getReducedMotionServerSnapshot() {
  return false
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  )
}

function easeOutStrong(t: number) {
  const rest = 1 - t
  return 1 - rest * rest * rest
}

type AnimatedAmountProps = {
  value: string
}

export function AnimatedAmount({ value }: AnimatedAmountProps) {
  const reduceMotion = usePrefersReducedMotion()
  const [displayCents, setDisplayCents] = useState(0)
  const displayedRef = useRef(0)
  const hasPlayedRef = useRef(false)
  const rafRef = useRef(0)

  useEffect(() => {
    const next = canonicalAmountToCents(value)
    const current = displayedRef.current
    const flippedSign =
      current !== 0 && next !== 0 && Math.sign(current) !== Math.sign(next)
    const from = !hasPlayedRef.current || flippedSign ? 0 : current

    hasPlayedRef.current = true

    if (reduceMotion || from === next) {
      cancelAnimationFrame(rafRef.current)
      displayedRef.current = next
      setDisplayCents(next)
      return
    }

    const startedAt = performance.now()
    cancelAnimationFrame(rafRef.current)

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / DURATION_MS)
      const cents = Math.round(from + (next - from) * easeOutStrong(progress))
      displayedRef.current = cents
      setDisplayCents(cents)

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick)
      }
    }

    rafRef.current = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(rafRef.current)
  }, [reduceMotion, value])

  return (
    <>
      <span aria-hidden>{formatBRL(displayCents / 100)}</span>
      <span className="sr-only">{formatBRL(value)}</span>
    </>
  )
}
