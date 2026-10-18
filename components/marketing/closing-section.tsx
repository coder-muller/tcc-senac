"use client"

import { useRef } from "react"
import Link from "next/link"
import { motion, useInView, useReducedMotion } from "motion/react"
import type { EventTone } from "@/lib/calendar/types"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

import { HourLine } from "./hour-line"
import { easeOutStrong, landTransition, revealTransition } from "./motion"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"

const COLUMNS = 7
const ROWS = 5

/**
 * A month filling up behind the invitation. The blocks keep clear of the
 * middle rows, where the words are, and fade toward the edges so the grid
 * reads as texture rather than a second calendar to look at.
 */
/** Days already spoken for, shaded the way an engraver shades a plate. */
const HATCHED = new Set([3, 9, 13, 22, 27, 32])

const BLOCKS: { cell: number; tone: EventTone }[] = [
  { cell: 1, tone: "session" },
  { cell: 4, tone: "rose" },
  { cell: 6, tone: "meeting" },
  { cell: 8, tone: "sage" },
  { cell: 12, tone: "internal" },
  { cell: 23, tone: "hold" },
  { cell: 26, tone: "session" },
  { cell: 29, tone: "meeting" },
  { cell: 31, tone: "rose" },
  { cell: 34, tone: "sage" },
]

export function ClosingSection() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.4 })
  const show = inView || Boolean(reduce)

  return (
    <section className="overflow-hidden pt-24 sm:pt-32">
      <div className="mx-auto max-w-6xl px-6">
        <HourLine time="17:30" className="mb-0 sm:mb-0" />
      </div>
      <div className="relative py-28 sm:py-40">
        <div
          ref={ref}
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto grid w-full max-w-3xl -translate-y-1/2 grid-cols-7 gap-2 [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_85%)] px-6"
          style={{ aspectRatio: `${COLUMNS} / ${ROWS}` }}
        >
          {Array.from({ length: COLUMNS * ROWS }, (_, index) => {
            const block = BLOCKS.find((item) => item.cell === index)

            return (
              <motion.span
                key={index}
                className="relative rounded-md bg-foreground/4"
                initial={reduce ? false : { opacity: 0 }}
                animate={show ? { opacity: 1 } : undefined}
                transition={{
                  ...landTransition,
                  duration: 0.5,
                  delay:
                    (index % COLUMNS) * 0.04 +
                    Math.floor(index / COLUMNS) * 0.06,
                }}
              >
                {HATCHED.has(index) ? (
                  <motion.span
                    className="absolute inset-0 rounded-md hatch text-brand/30"
                    initial={reduce ? false : { clipPath: "inset(0 100% 0 0)" }}
                    animate={show ? { clipPath: "inset(0 0% 0 0)" } : undefined}
                    transition={{
                      duration: 0.7,
                      ease: easeOutStrong,
                      delay: 0.9 + index * 0.02,
                    }}
                  />
                ) : null}
                {block ? (
                  <motion.span
                    data-event-tone={block.tone}
                    className={cn(
                      "absolute inset-x-1 top-1 h-1/2 rounded-sm bg-(--event-bg) opacity-70",
                      "before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:rounded-l-sm before:bg-(--event-accent)"
                    )}
                    initial={
                      reduce ? false : { opacity: 0, transform: "scale(0.9)" }
                    }
                    animate={
                      show ? { opacity: 0.7, transform: "scale(1)" } : undefined
                    }
                    transition={{
                      ...landTransition,
                      delay: 0.6 + BLOCKS.indexOf(block) * 0.09,
                    }}
                  />
                ) : null}
              </motion.span>
            )
          })}
        </div>

        <motion.div
          className="relative mx-auto flex max-w-2xl flex-col items-center px-6 text-center"
          initial={
            reduce ? false : { opacity: 0, transform: "translateY(16px)" }
          }
          animate={
            show ? { opacity: 1, transform: "translateY(0px)" } : undefined
          }
          transition={revealTransition}
        >
          <h2 className="text-3xl leading-[1.08] font-semibold tracking-[-0.035em] text-balance sm:text-5xl">
            Comece pelo próximo horário.
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-pretty text-muted-foreground">
            Entre com sua conta Google, dê um nome à empresa e marque o primeiro
            horário. Leva menos de um minuto.
          </p>
          <Button
            size="lg"
            className="group mt-9 h-11 rounded-full pr-4 pl-5 transition-transform duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
            nativeButton={false}
            render={
              <Link href="/sign-in">
                Começar agora
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  strokeWidth={2}
                  className="transition-transform duration-150 group-hover:translate-x-0.5"
                />
              </Link>
            }
          />
        </motion.div>
      </div>
    </section>
  )
}
