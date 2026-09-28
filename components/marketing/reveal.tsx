"use client"

import { motion, useReducedMotion, type Variants } from "motion/react"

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
