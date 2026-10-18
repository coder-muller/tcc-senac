"use client"

import { motion, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

import { easeOutStrong } from "./motion"

/**
 * The page is one working day, and every section opens on its hour the way
 * the time grid does: the time in mono, a hairline running out to the edge.
 * The `data-hour` it carries is what the day rail reads to know where the
 * reader is in the day.
 */
export function HourLine({
  time,
  className,
}: {
  time: string
  className?: string
}) {
  const reduce = useReducedMotion()

  return (
    <div
      data-hour={time}
      aria-hidden
      className={cn("mb-10 flex items-center gap-3 sm:mb-14", className)}
    >
      <motion.span
        className="font-mono text-xs text-muted-foreground tabular-nums"
        initial={reduce ? false : { opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 1 }}
        transition={{ duration: 0.4 }}
      >
        {time}
      </motion.span>
      <motion.span
        className="h-px flex-1 origin-left bg-foreground/12"
        initial={reduce ? false : { transform: "scaleX(0)" }}
        whileInView={{ transform: "scaleX(1)" }}
        viewport={{ once: true, amount: 1 }}
        transition={{ duration: 1.1, ease: easeOutStrong, delay: 0.1 }}
      />
    </div>
  )
}
