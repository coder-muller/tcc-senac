"use client"

import Link from "next/link"
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type Variants,
} from "motion/react"
import { ArrowDownIcon, ArrowRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

import { HeroDayTimeline } from "./hero-day-timeline"
import { scrollToSection } from "./landing-nav"
import { easeInOutStrong, easeOutStrong, revealTransition } from "./motion"

const enter: Variants = {
  hidden: { opacity: 0, transform: "translateY(14px)" },
  visible: { opacity: 1, transform: "translateY(0px)" },
}

/**
 * The headline sits over the day it describes: centred text, and under it one
 * working day stretched across the page, so the promise and the proof are
 * read in the same glance.
 */
export function LandingHero() {
  const reduce = useReducedMotion()

  return (
    <section className="relative flex min-h-[100dvh] flex-col justify-center overflow-hidden pt-28 pb-24 sm:pt-32 sm:pb-28">
      <motion.div
        className="mx-auto flex max-w-3xl flex-col items-center px-6 text-center"
        initial={reduce ? false : "hidden"}
        animate="visible"
        variants={{
          hidden: {},
          visible: { transition: { staggerChildren: 0.1 } },
        }}
      >
        <motion.h1
          variants={enter}
          transition={revealTransition}
          className="text-[2.6rem] leading-[1.02] font-semibold tracking-[-0.045em] text-balance sm:text-6xl lg:text-7xl"
        >
          Seu negócio cabe em um calendário.
        </motion.h1>

        <motion.p
          variants={enter}
          transition={revealTransition}
          className="mt-6 max-w-lg text-lg leading-relaxed text-pretty text-muted-foreground"
        >
          Marque o horário e o resto se junta: cliente, pagamento e o relatório
          do mês, sem lançar nada duas vezes.
        </motion.p>

        <motion.div
          variants={enter}
          transition={revealTransition}
          className="mt-9 flex flex-wrap items-center justify-center gap-2"
        >
          <Button
            size="lg"
            className="group h-11 rounded-full pr-4 pl-5 transition-transform duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
            nativeButton={false}
            render={
              <Link href="/sign-in">
                Começar agora
                <ArrowRightIcon className="transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            }
          />
        </motion.div>
      </motion.div>

      <HeroDayTimeline className="mx-auto mt-14 w-full max-w-7xl px-2 sm:mt-16 sm:px-6" />

      <ScrollCue />
    </section>
  )
}

/**
 * The way down. A capsule sitting where the eye lands after the day has
 * drawn, with an arrow that keeps travelling through its disc: the page goes
 * on below, and a click takes the reader there. It fades as soon as they
 * start scrolling, since by then it has done its job.
 */
function ScrollCue() {
  const reduce = useReducedMotion()
  const { scrollY } = useScroll()
  const opacity = useTransform(scrollY, [0, 160], [1, 0])

  return (
    <motion.div
      className="absolute inset-x-0 bottom-6 flex justify-center sm:bottom-8"
      style={{ opacity }}
    >
      <motion.div
        initial={reduce ? false : { opacity: 0, transform: "translateY(8px)" }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={{ ...revealTransition, delay: 2.2 }}
      >
        <motion.button
          type="button"
          onClick={() => scrollToSection("como-funciona", Boolean(reduce))}
          className="group flex h-10 items-center gap-2.5 rounded-full border bg-background/80 py-1 pr-1 pl-4 text-sm font-medium text-muted-foreground shadow-[0_1px_2px_-1px_oklch(0_0_0/0.08),0_12px_32px_-16px_oklch(0_0_0/0.22)] backdrop-blur-xl transition-colors duration-150 ease-out outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
          whileTap={reduce ? undefined : { transform: "scale(0.97)" }}
          transition={{ duration: 0.12, ease: easeOutStrong }}
        >
          Ver como funciona
          <span className="relative flex size-8 items-center justify-center overflow-hidden rounded-full bg-foreground text-background">
            {/* The arrow drops in from above, rests, and falls out below, so
              the disc reads as a window onto something moving downward. */}
            <motion.span
              className="flex"
              initial={false}
              animate={
                reduce
                  ? undefined
                  : {
                      transform: [
                        "translateY(-22px)",
                        "translateY(0px)",
                        "translateY(0px)",
                        "translateY(22px)",
                      ],
                    }
              }
              transition={{
                duration: 1.8,
                times: [0, 0.3, 0.7, 1],
                ease: [easeOutStrong, "linear", easeInOutStrong],
                repeat: Infinity,
                repeatDelay: 0.3,
                delay: 2.8,
              }}
            >
              <ArrowDownIcon className="size-4" />
            </motion.span>
          </span>
        </motion.button>
      </motion.div>
    </motion.div>
  )
}
