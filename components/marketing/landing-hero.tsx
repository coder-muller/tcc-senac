"use client"

import { useSyncExternalStore } from "react"
import Link from "next/link"
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type Variants,
} from "motion/react"
import { ArrowRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

import { HeroWeekMock } from "./hero-week-mock"
import { scrollToSection } from "./landing-nav"
import { revealTransition } from "./motion"

const enter: Variants = {
  hidden: { opacity: 0, transform: "translateY(14px)" },
  visible: { opacity: 1, transform: "translateY(0px)" },
}

const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)"

function subscribeFinePointer(onChange: () => void) {
  const query = window.matchMedia(FINE_POINTER_QUERY)
  query.addEventListener("change", onChange)

  return () => query.removeEventListener("change", onChange)
}

function readFinePointer() {
  return window.matchMedia(FINE_POINTER_QUERY).matches
}

/** Only a fine pointer hovers; a thumb tilting the week would just be noise. */
function useFinePointer() {
  return useSyncExternalStore(
    subscribeFinePointer,
    readFinePointer,
    () => false
  )
}

export function LandingHero() {
  const reduce = useReducedMotion()
  const finePointer = useFinePointer()

  // The week leans a couple of degrees toward the cursor. Springs, not raw
  // position: a value that snaps to the pointer feels like a cursor trail,
  // one that settles feels like a card on a desk.
  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const springX = useSpring(pointerX, { stiffness: 120, damping: 20 })
  const springY = useSpring(pointerY, { stiffness: 120, damping: 20 })
  const rotateY = useTransform(springX, [-0.5, 0.5], [-3, 3])
  const rotateX = useTransform(springY, [-0.5, 0.5], [3, -3])

  function trackPointer(event: React.PointerEvent<HTMLDivElement>) {
    if (!finePointer || reduce) {
      return
    }

    const bounds = event.currentTarget.getBoundingClientRect()
    pointerX.set((event.clientX - bounds.left) / bounds.width - 0.5)
    pointerY.set((event.clientY - bounds.top) / bounds.height - 0.5)
  }

  function releasePointer() {
    pointerX.set(0)
    pointerY.set(0)
  }

  return (
    <section className="relative overflow-hidden pt-28 pb-16 sm:pt-32 sm:pb-24 lg:pb-28">
      <div className="mx-auto grid max-w-6xl gap-12 px-6 lg:grid-cols-12 lg:items-center lg:gap-10">
        <motion.div
          className="flex flex-col items-start lg:col-span-5"
          initial={reduce ? false : "hidden"}
          animate="visible"
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.11 } },
          }}
        >
          <motion.h1
            variants={enter}
            transition={revealTransition}
            className="text-[2.6rem] leading-[1.02] font-semibold tracking-[-0.04em] text-balance sm:text-6xl lg:text-[3.6rem] xl:text-6xl"
          >
            Seu negócio cabe em um calendário.
          </motion.h1>

          <motion.p
            variants={enter}
            transition={revealTransition}
            className="mt-6 max-w-md text-lg leading-relaxed text-pretty text-muted-foreground"
          >
            Marque o horário e o resto se junta: cliente, pagamento e o
            relatório do mês, sem lançar nada duas vezes.
          </motion.p>

          <motion.div
            variants={enter}
            transition={revealTransition}
            className="mt-9 flex flex-wrap items-center gap-3"
          >
            <Button
              size="lg"
              className="group h-11 px-5 transition-transform duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
              nativeButton={false}
              render={
                <Link href="/sign-in">
                  Começar agora
                  <ArrowRightIcon className="transition-transform duration-150 group-hover:translate-x-0.5" />
                </Link>
              }
            />
            <Button
              size="lg"
              variant="ghost"
              className="h-11 px-4 text-muted-foreground hover:text-foreground"
              onClick={() => scrollToSection("como-funciona", Boolean(reduce))}
            >
              Ver como funciona
            </Button>
          </motion.div>
        </motion.div>

        <motion.div
          className="lg:col-span-7"
          initial={
            reduce ? false : { opacity: 0, transform: "translateY(24px)" }
          }
          animate={{ opacity: 1, transform: "translateY(0px)" }}
          transition={{ ...revealTransition, duration: 0.8, delay: 0.25 }}
          onPointerMove={trackPointer}
          onPointerLeave={releasePointer}
        >
          <motion.div
            style={{ rotateX, rotateY, transformPerspective: 1400 }}
            className="will-change-transform"
          >
            <HeroWeekMock className="h-[27rem] sm:h-[30rem]" />
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
