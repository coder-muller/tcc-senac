"use client"

import { useEffect, useRef, useState } from "react"
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react"

import type { EventTone } from "@/lib/calendar/types"
import { cn } from "@/lib/utils"

import { MockEvent } from "./mock"
import { easeInOutStrong, easeOutStrong } from "./motion"

const FIRST_HOUR = 8
const HOURS = 10
const NOW_HOUR = 11.25

type DayEvent = {
  lane: number
  start: number
  end: number
  title: string
  tone: EventTone
  /** Carries the fence until the client answers the WhatsApp link. */
  awaiting?: boolean
}

/**
 * One Wednesday laid flat, three agendas side by side. The trades are mixed
 * on purpose: a salon, a consultant, a music teacher, a studio. The day does
 * not care what the appointment is for, and it should say so before the copy.
 */
const EVENTS: DayEvent[] = [
  {
    lane: 0,
    start: 8.5,
    end: 9.5,
    title: "Avaliação inicial",
    tone: "session",
  },
  { lane: 0, start: 10, end: 11, title: "Corte e cor", tone: "rose" },
  {
    lane: 0,
    start: 14,
    end: 15,
    title: "Marina Cotrim",
    tone: "rose",
    awaiting: true,
  },
  {
    lane: 0,
    start: 16,
    end: 17.5,
    title: "Fechamento do mês",
    tone: "internal",
  },
  {
    lane: 1,
    start: 9,
    end: 10.5,
    title: "Consultoria · Tiago Lemos",
    tone: "meeting",
  },
  { lane: 1, start: 11, end: 12, title: "Rafael Duarte", tone: "sage" },
  { lane: 1, start: 13, end: 13.75, title: "Retorno", tone: "session" },
  { lane: 1, start: 15, end: 16, title: "Sessão 3/8", tone: "session" },
  { lane: 2, start: 9.5, end: 10.5, title: "Aula de violão", tone: "internal" },
  {
    lane: 2,
    start: 12.5,
    end: 13.5,
    title: "Beatriz Nogueira",
    tone: "session",
  },
  {
    lane: 2,
    start: 14.5,
    end: 16,
    title: "Ensaio fotográfico",
    tone: "internal",
  },
  { lane: 2, start: 17, end: 18, title: "Manutenção", tone: "hold" },
]

const LANES = 3

function formatHour(hour: number) {
  const whole = Math.floor(hour)
  const minutes = Math.round((hour - whole) * 60)

  return `${String(whole).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}

function percent(hour: number) {
  return ((hour - FIRST_HOUR) / HOURS) * 100
}

/**
 * The hero's figure: a working day read left to right, the way the eye reads
 * the headline above it. Blocks draw themselves along the hours, the now line
 * settles in, and a beat later the one fenced appointment is confirmed.
 */
export function HeroDayTimeline({ className }: { className?: string }) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.3 })
  const [settled, setSettled] = useState(false)
  // Reduced motion skips straight to the finished day.
  const show = inView || Boolean(reduce)
  const confirmed = settled || Boolean(reduce)

  // The answer arrives after the day has finished drawing, so it reads as
  // something that happened to the agenda rather than part of it.
  useEffect(() => {
    if (reduce || !inView) {
      return
    }

    const timer = window.setTimeout(() => setSettled(true), 3200)

    return () => window.clearTimeout(timer)
  }, [inView, reduce])

  return (
    <div
      ref={ref}
      aria-hidden
      className={cn(
        "overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent)]",
        className
      )}
    >
      {/* A phone cannot fit ten hours legibly, so the track widens and slides
          to keep the morning-to-afternoon stretch around the now line. */}
      <div className="w-[166.667%] -translate-x-[20%] sm:w-[125%] sm:-translate-x-[10%] lg:w-full lg:translate-x-0">
        <div className="relative pt-8">
          <div className="absolute inset-x-0 top-5 bottom-0">
            {Array.from({ length: HOURS + 1 }, (_, index) => (
              <motion.span
                key={index}
                className="absolute inset-y-0 w-px bg-border/70"
                style={{ left: `${(index / HOURS) * 100}%` }}
                initial={reduce ? false : { opacity: 0 }}
                animate={show ? { opacity: 1 } : undefined}
                transition={{ duration: 0.6, delay: 0.1 + index * 0.03 }}
              />
            ))}
          </div>

          <div className="relative flex flex-col gap-2">
            {Array.from({ length: LANES }, (_, lane) => (
              <div
                key={lane}
                className="relative h-14 rounded-lg bg-foreground/[0.025] sm:h-16"
              >
                {EVENTS.filter((event) => event.lane === lane).map((event) => (
                  <TimelineBlock
                    key={event.title}
                    event={event}
                    show={show}
                    confirmed={confirmed}
                  />
                ))}
              </div>
            ))}
          </div>

          {/* The now line drifts over two minutes: too slow to watch, just
              fast enough that a second glance finds it somewhere else. */}
          <motion.div
            className="pointer-events-none absolute top-0 bottom-0 z-20"
            style={{ left: `${percent(NOW_HOUR)}%` }}
            initial={reduce ? false : { opacity: 0 }}
            animate={show ? { opacity: 1 } : undefined}
            transition={{ duration: 0.5, delay: 1.4 }}
          >
            <motion.div
              className="relative h-full"
              animate={
                reduce || !show
                  ? undefined
                  : { transform: ["translateX(0px)", "translateX(20px)"] }
              }
              transition={{ duration: 120, ease: "linear", delay: 1.4 }}
            >
              <span className="absolute top-0 left-0 -translate-x-1/2 rounded-full bg-calendar-now px-1.5 py-0.5 font-mono text-[10px] leading-none font-medium text-background tabular-nums">
                {formatHour(NOW_HOUR)}
              </span>
              <span className="absolute top-5 bottom-0 left-0 w-px -translate-x-1/2 bg-calendar-now" />
            </motion.div>
          </motion.div>
        </div>

        <div className="relative mt-3 h-4">
          {Array.from({ length: HOURS + 1 }, (_, index) => (
            <span
              key={index}
              className={cn(
                "absolute top-0 -translate-x-1/2 font-mono text-[10px] text-muted-foreground tabular-nums",
                (index === 0 || index === HOURS) && "opacity-0"
              )}
              style={{ left: `${(index / HOURS) * 100}%` }}
            >
              {formatHour(FIRST_HOUR + index)}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function TimelineBlock({
  event,
  show,
  confirmed,
}: {
  event: DayEvent
  show: boolean
  confirmed: boolean
}) {
  const reduce = useReducedMotion()
  const past = event.end <= NOW_HOUR
  const awaiting = Boolean(event.awaiting)

  return (
    <div
      className="absolute inset-y-1"
      style={{
        left: `calc(${percent(event.start)}% + 2px)`,
        width: `calc(${((event.end - event.start) / HOURS) * 100}% - 4px)`,
      }}
    >
      <motion.div
        className="h-full"
        // Each block draws from its start hour toward its end, and the sweep
        // follows the clock, so the day fills the way it will be lived.
        initial={
          reduce
            ? false
            : { clipPath: "inset(0 100% 0 0 round 6px)", opacity: 0 }
        }
        animate={
          show
            ? {
                clipPath: "inset(0 0% 0 0 round 6px)",
                opacity: past ? 0.55 : 1,
              }
            : undefined
        }
        transition={{
          duration: 0.55,
          ease: easeOutStrong,
          delay: 0.35 + (event.start - FIRST_HOUR) * 0.09 + event.lane * 0.04,
        }}
      >
        <MockEvent
          tone={event.tone}
          title={event.title}
          time={`${formatHour(event.start)} - ${formatHour(event.end)}`}
          unconfirmed={awaiting && !confirmed}
          compact={event.end - event.start < 0.9}
          className="h-full"
        />
      </motion.div>
      {awaiting ? <ConfirmationCheck confirmed={confirmed} /> : null}
    </div>
  )
}

/** How long the check stays on the block before it leaves. */
const CHECK_HOLD_MS = 1500

/**
 * The answer arriving: a check pops onto the block, draws its stroke, and
 * leaves once the fence is gone. The block without its dashed outline is the
 * lasting record; the check only marks the moment it changed.
 */
function ConfirmationCheck({ confirmed }: { confirmed: boolean }) {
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
