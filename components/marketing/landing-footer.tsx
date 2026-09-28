"use client"

import { motion, useReducedMotion } from "motion/react"

import { LogoIcon } from "@/components/ui/logo-icon"

import { easeOutStrong } from "./motion"

const WORDMARK = "MOMENT"

export function LandingFooter() {
  return (
    <footer className="relative overflow-hidden pt-16 sm:pt-24">
      <p className="sr-only">Moment</p>
      <FooterWordmark />
    </footer>
  )
}

/**
 * The name set as large as the page allows and cut by the bottom edge, so the
 * page ends on the brand and nothing else. The mark stands at
 * cap height beside it; the letters rise into place one after another the
 * first time the footer scrolls in.
 */
function FooterWordmark() {
  const reduce = useReducedMotion()

  return (
    <motion.div
      aria-hidden
      className="mx-auto max-w-6xl [mask-image:linear-gradient(to_bottom,black_45%,transparent)] px-6 select-none"
      initial={reduce ? false : "hidden"}
      whileInView="visible"
      viewport={{ once: true, amount: 0.4 }}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.05 } },
      }}
    >
      <div className="-mb-[0.14em] flex items-baseline justify-between text-[clamp(4rem,16.5vw,13rem)] leading-[0.8] font-semibold tracking-[-0.03em] text-foreground">
        <motion.span
          className="flex"
          variants={rise}
          transition={riseTransition}
        >
          <LogoIcon className="size-[0.72em]" />
        </motion.span>
        <span className="flex">
          {Array.from(WORDMARK).map((letter, index) => (
            <motion.span
              key={index}
              className="inline-block"
              variants={rise}
              transition={riseTransition}
            >
              {letter}
            </motion.span>
          ))}
        </span>
      </div>
    </motion.div>
  )
}

const rise = {
  hidden: { opacity: 0, transform: "translateY(40%)" },
  visible: { opacity: 1, transform: "translateY(0%)" },
}

const riseTransition = { duration: 0.9, ease: easeOutStrong }
