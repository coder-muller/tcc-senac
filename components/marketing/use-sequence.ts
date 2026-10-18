"use client"

import { useEffect, useState } from "react"
import { useReducedMotion } from "motion/react"

type SequenceOptions = {
  /** Milliseconds after the last mark before the sequence starts over. */
  loopAfter?: number
  /** The phase reduced motion holds, when the finished one hides the point. */
  rest?: number
}

/**
 * Walks a mock through its phases on a timer. `marks[i]` is the millisecond
 * at which phase `i + 1` begins; phase 0 is the starting state.
 *
 * Nothing runs until `enabled` (usually "is on screen"), timers are torn
 * down the moment it stops being true, and reduced motion holds the last
 * phase so the figure is simply finished instead of frozen half-way.
 */
export function useSequence(
  marks: readonly number[],
  enabled: boolean,
  { loopAfter, rest }: SequenceOptions = {}
) {
  const reduce = useReducedMotion()
  const [phase, setPhase] = useState(0)

  useEffect(() => {
    if (!enabled || reduce) {
      return
    }

    const timers: number[] = []

    function run() {
      // A zero-delay reset instead of a synchronous one: this also covers a
      // loop coming back around and a figure scrolled away and back.
      timers.push(window.setTimeout(() => setPhase(0), 0))
      marks.forEach((ms, index) => {
        timers.push(window.setTimeout(() => setPhase(index + 1), ms))
      })

      if (loopAfter !== undefined) {
        const last = marks[marks.length - 1] ?? 0
        timers.push(window.setTimeout(run, last + loopAfter))
      }
    }

    run()

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer))
    }
  }, [enabled, loopAfter, marks, reduce])

  return reduce ? (rest ?? marks.length) : phase
}
