"use client"

import { useEffect, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"

import { easeInOutStrong, easeOutStrong } from "./motion"

/** How long the check stays on the block before it leaves. */
const CHECK_HOLD_MS = 1500

/**
 * The answer arriving: a check pops onto the block, draws its stroke, and
 * leaves once the fence is gone. The block without its dashed outline is the
 * lasting record; the check only marks the moment it changed.
 */
export function ConfirmationCheck({ confirmed }: { confirmed: boolean }) {
  const reduce = useReducedMotion()
  const [done, setDone] = useState(false)
  // Reduced motion lands on the finished day, where there is nothing to mark.
  const visible = confirmed && !done && !reduce

  useEffect(() => {
    if (!confirmed || reduce) {
      return
    }

    const timer = window.setTimeout(() => setDone(true), CHECK_HOLD_MS)

    return () => window.clearTimeout(timer)
  }, [confirmed, reduce])

  return (
    <AnimatePresence>
      {visible ? (
        <motion.span
          key="check"
          className="absolute top-1/2 right-2 z-10 flex size-6 items-center justify-center rounded-full bg-foreground text-background shadow-sm"
          initial={{
            opacity: 0,
            transform: "translateY(-50%) scale(0.9)",
            filter: "blur(0px)",
          }}
          animate={{ opacity: 1, transform: "translateY(-50%) scale(1)" }}
          // Leaving mirrors arriving: the stroke un-draws first, then the
          // disc sinks back into the block, blurred so it dissolves rather
          // than blinks out.
          exit={{
            opacity: 0,
            transform: "translateY(-50%) scale(0.85)",
            filter: "blur(2px)",
            transition: { duration: 0.24, ease: easeOutStrong, delay: 0.12 },
          }}
          transition={{ type: "spring", duration: 0.4, bounce: 0.25 }}
        >
          {/* Lucide's check path, drawn by hand so the stroke can trace in. */}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-3.5"
          >
            <motion.path
              d="M20 6 9 17l-5-5"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              exit={{
                pathLength: 0,
                transition: { duration: 0.18, ease: easeInOutStrong },
              }}
              transition={{ duration: 0.3, ease: easeOutStrong, delay: 0.12 }}
            />
          </svg>
        </motion.span>
      ) : null}
    </AnimatePresence>
  )
}
