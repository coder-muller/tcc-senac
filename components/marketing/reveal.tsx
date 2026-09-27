"use client"

import { motion, useReducedMotion, type Variants } from "motion/react"

import { cn } from "@/lib/utils"

import { revealTransition } from "./motion"

const itemVariants: Variants = {
  hidden: { opacity: 0, transform: "translateY(16px)" },
  visible: { opacity: 1, transform: "translateY(0px)" },
}

type RevealProps = {
  children: React.ReactNode
  className?: string
  /** Seconds to hold before the reveal starts, for parts that follow another. */
  delay?: number
  /** How much of the element must be on screen before it reveals. */
  amount?: number
}

/**
 * One block that fades and rises the first time it scrolls into view. With
 * reduced motion it is simply there, no initial state at all, so nothing
 * on the page ever waits on an animation to be readable.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  amount = 0.3,
}: RevealProps) {
  const reduce = useReducedMotion()

  return (
    <motion.div
      className={className}
      variants={itemVariants}
      initial={reduce ? false : "hidden"}
      whileInView="visible"
      viewport={{ once: true, amount }}
      transition={{ ...revealTransition, delay }}
    >
      {children}
    </motion.div>
  )
}

type RevealGroupProps = {
  children: React.ReactNode
  className?: string
  /** Seconds between one child and the next. */
  stagger?: number
  amount?: number
}

/**
 * Children reveal one after another rather than as one slab. Each child is a
 * `RevealItem`; the group only owns the timing.
 */
export function RevealGroup({
  children,
  className,
  stagger = 0.07,
  amount = 0.25,
}: RevealGroupProps) {
  const reduce = useReducedMotion()

  return (
    <motion.div
      className={className}
      initial={reduce ? false : "hidden"}
      whileInView="visible"
      viewport={{ once: true, amount }}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: stagger } },
      }}
    >
      {children}
    </motion.div>
  )
}

export function RevealItem({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <motion.div
      className={cn(className)}
      variants={itemVariants}
      transition={revealTransition}
    >
      {children}
    </motion.div>
  )
}
