"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import {
  AnimatePresence,
  motion,
  useIsPresent,
  useReducedMotion,
  type Variants,
} from "motion/react"

const EASE = [0.23, 1, 0.32, 1] as const
const DISTANCE = 12

export type StepDirection = 1 | -1

const variants: Variants = {
  enter: ({ direction, reduce }: { direction: number; reduce: boolean }) => ({
    opacity: 0,
    x: reduce ? 0 : direction * DISTANCE,
  }),
  center: { opacity: 1, x: 0 },
  exit: ({ direction, reduce }: { direction: number; reduce: boolean }) => ({
    opacity: 0,
    x: reduce ? 0 : -direction * DISTANCE,
    pointerEvents: "none" as const,
  }),
}

function StepPane({
  custom,
  children,
}: {
  custom: { direction: number; reduce: boolean }
  children: ReactNode
}) {
  // The leaving step must not be reachable by keyboard or screen reader.
  const isPresent = useIsPresent()

  return (
    <motion.div
      custom={custom}
      variants={variants}
      initial="enter"
      animate="center"
      exit="exit"
      inert={!isPresent}
      transition={{ duration: 0.2, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}

/**
 * Swaps the step inside a card as one object: the old step leaves while the
 * new one arrives (forward from the right, back from the left) and the card's
 * height follows the new content in the same timing family.
 */
export function StepTransition({
  stepKey,
  direction,
  children,
}: {
  stepKey: string
  direction: StepDirection
  children: ReactNode
}) {
  const reduce = useReducedMotion() ?? false
  const contentRef = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<number | null>(null)

  // The leaving step is taken out of flow, so this is always the new height.
  useEffect(() => {
    const element = contentRef.current
    if (!element) return

    const observer = new ResizeObserver(([entry]) => {
      setHeight(entry?.borderBoxSize?.[0]?.blockSize ?? element.offsetHeight)
    })
    observer.observe(element)

    return () => observer.disconnect()
  }, [])

  const custom = { direction, reduce }

  return (
    // The 4px bleed keeps focus rings from being clipped by the overflow.
    <motion.div
      className="-m-1 overflow-clip"
      initial={false}
      animate={height === null ? undefined : { height }}
      transition={{ duration: reduce ? 0 : 0.2, ease: EASE }}
    >
      <div ref={contentRef} className="relative p-1">
        <AnimatePresence mode="popLayout" initial={false} custom={custom}>
          <StepPane key={stepKey} custom={custom}>
            {children}
          </StepPane>
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
