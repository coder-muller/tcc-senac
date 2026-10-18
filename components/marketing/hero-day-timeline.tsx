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
import { ConfirmationCheck } from "./confirmation-check"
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

/** The earliest half hour after the now line: the past is not bookable. */
const FIRST_BOOKABLE = Math.ceil(NOW_HOUR * 2) / 2
const LAST_HOUR = FIRST_HOUR + HOURS
/** A booking the reader makes; its tone rotates so a few in a row stay apart. */
const BOOKING_TONES: EventTone[] = ["sage", "meeting", "rose", "session"]
/** A free hour in the middle of every breakpoint's window, for the invitation. */
const HINT_SLOT: Slot = { lane: 0, start: 12, end: 13 }
/** How long the fence stays on a fresh booking before the client answers. */
const ANSWER_DELAY_MS = 1400

type Slot = { lane: number; start: number; end: number }
type Booking = DayEvent & { id: number; confirmed: boolean }

function overlaps(slot: Slot, events: Slot[]) {
  return events.some(
    (event) =>
      event.lane === slot.lane &&
      slot.start < event.end &&
      event.start < slot.end
  )
}

/**
 * The hour under the pointer, snapped to the half hour, as long a slot as fits
 * there: an hour when it can, half an hour against a neighbour, nothing on top
 * of an appointment or behind the now line.
 */
function slotAt(lane: number, hour: number, events: Slot[]): Slot | null {
  const start = Math.floor(hour * 2) / 2

  if (start < FIRST_BOOKABLE || start >= LAST_HOUR) {
    return null
  }

  for (const length of [1, 0.5]) {
    const slot = { lane, start, end: Math.min(LAST_HOUR, start + length) }

    if (slot.end > slot.start && !overlaps(slot, events)) {
      return slot
    }
  }

  return null
}

/**
 * The hero's figure: a working day read left to right, the way the eye reads
 * the headline above it. Blocks draw themselves along the hours, the now line
 * settles in, and a beat later the one fenced appointment is confirmed.
 *
 * Then the day is the reader's. Every free hour after the now line answers the
 * pointer with a hatched slot, and a click books it: the block lands fenced,
 * the way a new appointment does, and the client's answer arrives a moment
 * later. Until the reader touches it, a hand rests on one free hour to say so.
 */
export function HeroDayTimeline({ className }: { className?: string }) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.3 })
  const [settled, setSettled] = useState(false)
  const [inviting, setInviting] = useState(false)
  const [touched, setTouched] = useState(false)
  const [ghost, setGhost] = useState<Slot | null>(null)
  const [bookings, setBookings] = useState<Booking[]>([])
  const nextId = useRef(0)
  // Where a primary press began, so only a click on a lane books: a right
  // click, or a drag that ends over a free hour, does not.
  const press = useRef<{ lane: number; x: number } | null>(null)
  // Reduced motion skips straight to the finished day.
  const show = inView || Boolean(reduce)
  const confirmed = settled || Boolean(reduce)
  const taken: Slot[] = [...EVENTS, ...bookings]

  // The answer arrives after the day has finished drawing, so it reads as
  // something that happened to the agenda rather than part of it. The
  // invitation waits until that moment has passed.
  useEffect(() => {
    if (!inView && !reduce) {
      return
    }

    const answer = reduce
      ? undefined
      : window.setTimeout(() => setSettled(true), 3200)
    const invite = window.setTimeout(
      () => setInviting(true),
      reduce ? 600 : 5600
    )

    return () => {
      window.clearTimeout(answer)
      window.clearTimeout(invite)
    }
  }, [inView, reduce])

  function hourAt(event: React.PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()

    return FIRST_HOUR + ((event.clientX - rect.left) / rect.width) * HOURS
  }

  function track(lane: number, event: React.PointerEvent<HTMLDivElement>) {
    if (!show) {
      return
    }

    setTouched(true)
    // Over a block the pointer is reading it, not looking for a gap.
    const onBlock = (event.target as HTMLElement).closest("[data-block]")
    setGhost(onBlock ? null : slotAt(lane, hourAt(event), taken))
  }

  function book(lane: number, event: React.PointerEvent<HTMLDivElement>) {
    if (!show) {
      return
    }

    setTouched(true)
    const slot = slotAt(lane, hourAt(event), taken)

    if (!slot) {
      return
    }

    const id = nextId.current++
    setBookings((previous) => [
      ...previous,
      {
        ...slot,
        id,
        title: "Seu horário",
        tone: BOOKING_TONES[id % BOOKING_TONES.length]!,
        awaiting: true,
        confirmed: Boolean(reduce),
      },
    ])
    setGhost(null)

    if (!reduce) {
      window.setTimeout(() => {
        setBookings((previous) =>
          previous.map((booking) =>
            booking.id === id ? { ...booking, confirmed: true } : booking
          )
        )
      }, ANSWER_DELAY_MS)
    }
  }

  const hint = inviting && !touched && !overlaps(HINT_SLOT, bookings)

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

          {/* The past is shaded the way an engraver shades: hatching up to the
              now line, so the free hours ahead are the ones that look open. */}
          <motion.div
            className="pointer-events-none absolute top-5 bottom-0 left-0 text-foreground/[0.06]"
            style={{ width: `${percent(NOW_HOUR)}%` }}
            initial={reduce ? false : { opacity: 0 }}
            animate={show ? { opacity: 1 } : undefined}
            transition={{ duration: 0.8, delay: 1.2 }}
          >
            <span className="absolute inset-0 hatch" />
          </motion.div>

          <div className="relative flex flex-col gap-2">
            {Array.from({ length: LANES }, (_, lane) => (
              <div
                key={lane}
                className={cn(
                  "relative h-14 touch-manipulation rounded-lg bg-foreground/[0.025] sm:h-16",
                  ghost?.lane === lane && "cursor-pointer"
                )}
                onPointerMove={(event) => track(lane, event)}
                onPointerLeave={() => setGhost(null)}
                onPointerDown={(event) => {
                  press.current =
                    event.button === 0 ? { lane, x: event.clientX } : null
                }}
                onPointerUp={(event) => {
                  const start = press.current
                  press.current = null

                  if (
                    event.button === 0 &&
                    start?.lane === lane &&
                    Math.abs(event.clientX - start.x) < 8
                  ) {
                    book(lane, event)
                  }
                }}
              >
                {EVENTS.filter((event) => event.lane === lane).map((event) => (
                  <TimelineBlock
                    key={event.title}
                    event={event}
                    show={show}
                    confirmed={confirmed}
                  />
                ))}
                {bookings
                  .filter((booking) => booking.lane === lane)
                  .map((booking) => (
                    <TimelineBlock
                      key={booking.id}
                      event={booking}
                      show
                      confirmed={booking.confirmed}
                      immediate
                    />
                  ))}
                <AnimatePresence>
                  {ghost?.lane === lane ? (
                    <GhostSlot key="ghost" slot={ghost} />
                  ) : null}
                  {hint && !ghost && HINT_SLOT.lane === lane ? (
                    <GhostSlot key="hint" slot={HINT_SLOT} inviting />
                  ) : null}
                </AnimatePresence>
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

/**
 * A free hour offered to the pointer: hatched in steel inside a dashed edge,
 * with its start time, the way a slot looks before anything is in it. As the
 * invitation it breathes, and a hand taps it.
 */
function GhostSlot({
  slot,
  inviting = false,
}: {
  slot: Slot
  inviting?: boolean
}) {
  const reduce = useReducedMotion()

  return (
    <motion.div
      className="pointer-events-none absolute inset-y-1 z-10"
      style={{
        left: `calc(${percent(slot.start)}% + 2px)`,
        width: `calc(${((slot.end - slot.start) / HOURS) * 100}% - 4px)`,
      }}
      initial={reduce ? false : { opacity: 0, transform: "scale(0.97)" }}
      animate={{ opacity: 1, transform: "scale(1)" }}
      exit={{
        opacity: 0,
        transform: "scale(0.98)",
        transition: { duration: 0.12 },
      }}
      transition={{ duration: 0.16, ease: easeOutStrong }}
    >
      <motion.div
        className="relative flex h-full items-center gap-1 overflow-hidden rounded-md bg-brand/[0.06] pl-2 text-brand outline-1 outline-offset-[-1px] outline-brand/50 outline-dashed"
        animate={inviting && !reduce ? { opacity: [1, 0.55, 1] } : undefined}
        transition={{ duration: 2.4, ease: easeInOutStrong, repeat: Infinity }}
      >
        <span className="absolute inset-0 hatch opacity-25" />
        <span className="relative font-mono text-[10px] leading-none font-medium tabular-nums">
          +{formatHour(slot.start)}
        </span>
      </motion.div>
      {inviting ? <TapHint /> : null}
    </motion.div>
  )
}

/** A pointer that drifts onto the free hour and presses it, again and again. */
function TapHint() {
  const reduce = useReducedMotion()

  if (reduce) {
    return null
  }

  return (
    <motion.span
      className="absolute top-1/2 left-1/2 text-foreground drop-shadow-[0_1px_1px_oklch(0_0_0/0.25)]"
      initial={{ opacity: 0, transform: "translate(10px, 14px)" }}
      animate={{
        opacity: [0, 1, 1, 1, 1],
        transform: [
          "translate(10px, 14px) scale(1)",
          "translate(0px, 0px) scale(1)",
          "translate(0px, 0px) scale(0.88)",
          "translate(0px, 0px) scale(1)",
          "translate(0px, 0px) scale(1)",
        ],
      }}
      transition={{
        duration: 2.4,
        times: [0, 0.35, 0.5, 0.62, 1],
        ease: easeOutStrong,
        repeat: Infinity,
        repeatDelay: 0.6,
      }}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="currentColor">
        <path
          d="M5 3.5 19 10l-6.2 1.9L10 18.5Z"
          stroke="var(--background)"
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      </svg>
    </motion.span>
  )
}

function TimelineBlock({
  event,
  show,
  confirmed,
  immediate = false,
}: {
  event: DayEvent
  show: boolean
  confirmed: boolean
  /** Booked by the reader: it lands now instead of waiting its turn. */
  immediate?: boolean
}) {
  const reduce = useReducedMotion()
  const past = event.end <= NOW_HOUR
  const awaiting = Boolean(event.awaiting)

  return (
    <div
      data-block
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
          delay: immediate
            ? 0
            : 0.35 + (event.start - FIRST_HOUR) * 0.09 + event.lane * 0.04,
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
      {awaiting ? (
        <ConfirmationCheck key={String(confirmed)} confirmed={confirmed} />
      ) : null}
    </div>
  )
}
