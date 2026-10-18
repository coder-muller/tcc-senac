"use client"

import { useRef } from "react"
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react"
import { cn } from "@/lib/utils"
import { LogoIcon } from "@/components/ui/logo-icon"
import { Spinner } from "@/components/ui/spinner"

import { ConfirmationCheck } from "./confirmation-check"
import { MockEvent, MockSurface } from "./mock"
import { easeInOutStrong, easeOutStrong, popIn, riseIn } from "./motion"
import { useSequence } from "./use-sequence"
import { HugeiconsIcon } from "@hugeicons/react"
import { Tick02Icon } from "@hugeicons/core-free-icons"

/**
 * The whole trip, on the client's phone: someone is typing, the message
 * lands, the link is tapped, the page slides in, Confirmar presença is
 * pressed, and the answer travels back to the agenda, where the fence falls.
 * Then it plays again.
 */
const MARKS = [500, 1500, 2700, 3000, 4100, 4350, 5100, 5700, 6400] as const

const PHASE = {
  typing: 1,
  message: 2,
  tapLink: 3,
  page: 4,
  tapButton: 5,
  confirming: 6,
  confirmed: 7,
  beam: 8,
  agenda: 9,
} as const

const AGENDA = [
  { time: "09:00", title: "Rafael Duarte", tone: "sage", fenced: false },
  { time: "11:00", title: "Beatriz Nogueira", tone: "session", fenced: true },
  { time: "14:00", title: "Marina Cotrim", tone: "rose", fenced: true },
  { time: "15:30", title: "Tiago Lemos", tone: "meeting", fenced: false },
  { time: "17:00", title: "Sessão 4/8", tone: "internal", fenced: true },
] as const

const LIVE_ROW = "Marina Cotrim"

export function ConfirmationDemo({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { amount: 0.35 })
  const phase = useSequence(MARKS, inView, { loopAfter: 3200 })

  return (
    <div
      ref={ref}
      className={cn(
        "grid grid-cols-1 items-center lg:grid-cols-[minmax(0,1fr)_minmax(4rem,9rem)_auto]",
        className
      )}
    >
      <div className="order-3 mx-auto w-full max-w-md lg:order-1 lg:max-w-none">
        <AgendaCard done={phase >= PHASE.agenda} />
      </div>
      <div className="order-2">
        <Beam firing={phase === PHASE.beam} lit={phase >= PHASE.agenda} />
      </div>
      <div className="order-1 lg:order-3">
        <Phone phase={phase} />
      </div>
    </div>
  )
}

function AgendaCard({ done }: { done: boolean }) {
  const reduce = useReducedMotion()
  const pending = done ? 2 : 3

  return (
    <MockSurface className="flex flex-col">
      <div className="flex h-12 items-center gap-2 border-b px-4">
        <span className="text-sm font-medium">Quarta, 30 de setembro</span>
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={pending}
              className="inline-block"
              {...riseIn(reduce)}
            >
              {pending} pendentes
            </motion.span>
          </AnimatePresence>
        </span>
      </div>

      <ul className="flex flex-col gap-2 p-4">
        {AGENDA.map((row) => {
          const live = row.title === LIVE_ROW

          return (
            <li key={row.title} className="flex items-center gap-3">
              <span className="w-10 shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                {row.time}
              </span>
              <div className="relative h-12 flex-1">
                <MockEvent
                  tone={row.tone}
                  title={row.title}
                  time={live ? "14:00 - 15:00" : undefined}
                  unconfirmed={live ? !done : row.fenced}
                  className={cn(
                    "h-full transition-[outline-color] duration-300",
                    !live && "opacity-55"
                  )}
                />
                {live ? (
                  <ConfirmationCheck key={String(done)} confirmed={done} />
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>

      <div className="flex h-12 items-center border-t px-4 text-xs text-muted-foreground">
        A cerca tracejada some quando o cliente responde.
      </div>
    </MockSurface>
  )
}

/**
 * The wire between the phone and the agenda. A bright segment runs along it
 * once, from the phone toward the block, and the wire stays lit afterward.
 */
function Beam({ firing, lit }: { firing: boolean; lit: boolean }) {
  const reduce = useReducedMotion()
  const run = firing && !reduce

  return (
    <div aria-hidden className="flex items-center justify-center">
      {/* Horizontal on desktop, where the phone sits to the right. */}
      <div
        className={cn(
          "relative hidden h-px w-full transition-colors duration-500 lg:block",
          lit ? "bg-foreground/45" : "bg-border"
        )}
      >
        {run ? (
          <motion.span
            className="absolute inset-0"
            initial={{ transform: "translateX(100%)", opacity: 0 }}
            animate={{
              transform: "translateX(0%)",
              opacity: [0, 1, 1, 0],
            }}
            transition={{
              duration: 0.7,
              ease: easeInOutStrong,
              opacity: { duration: 0.7, times: [0, 0.15, 0.8, 1] },
            }}
          >
            <span className="absolute top-1/2 left-0 h-[3px] w-12 -translate-y-1/2 rounded-full bg-foreground" />
          </motion.span>
        ) : null}
      </div>

      {/* Vertical on a phone, where the agenda sits below. */}
      <div
        className={cn(
          "relative h-16 w-px overflow-hidden transition-colors duration-500 lg:hidden",
          lit ? "bg-foreground/45" : "bg-border"
        )}
      >
        {run ? (
          <motion.span
            className="absolute inset-0"
            initial={{ transform: "translateY(-100%)" }}
            animate={{ transform: "translateY(100%)" }}
            transition={{ duration: 0.6, ease: easeInOutStrong }}
          >
            <span className="absolute inset-x-0 top-0 h-6 rounded-full bg-foreground" />
          </motion.span>
        ) : null}
      </div>
    </div>
  )
}

/** A finger landing: a soft disc that swells and fades where it touched. */
function Tap() {
  const reduce = useReducedMotion()

  if (reduce) {
    return null
  }

  return (
    <motion.span
      className="pointer-events-none absolute top-1/2 left-1/2 z-20 size-10 rounded-full bg-foreground/20"
      initial={{ opacity: 0, transform: "translate(-50%, -50%) scale(0.6)" }}
      animate={{
        opacity: [0, 1, 0],
        transform: [
          "translate(-50%, -50%) scale(0.6)",
          "translate(-50%, -50%) scale(1)",
          "translate(-50%, -50%) scale(1.25)",
        ],
      }}
      transition={{ duration: 0.55, ease: easeOutStrong }}
    />
  )
}

function Phone({ phase }: { phase: number }) {
  const reduce = useReducedMotion()
  const typing = phase === PHASE.typing
  const message = phase >= PHASE.message
  const page = phase >= PHASE.page

  return (
    <div
      aria-hidden
      className="relative mx-auto w-[16.5rem] rounded-[2.6rem] border bg-card p-2 shadow-[0_1px_2px_-1px_oklch(0_0_0/0.1),0_32px_64px_-32px_oklch(0_0_0/0.35)] dark:shadow-[inset_0_1px_0_oklch(1_0_0/0.12),0_0_0_1px_oklch(1_0_0/0.04),0_48px_96px_-36px_color-mix(in_oklch,var(--brand)_55%,transparent)]"
    >
      <div className="relative h-[31rem] overflow-hidden rounded-[2.1rem] bg-muted">
        <div className="relative z-30 flex h-9 items-center justify-between px-6 text-[11px] font-semibold tabular-nums">
          <span>09:12</span>
          <span className="absolute top-2 left-1/2 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
          <span className="h-2.5 w-5 rounded-[3px] border border-foreground/60 p-px">
            <span className="block h-full w-3/4 rounded-[1px] bg-foreground/70" />
          </span>
        </div>

        <div className="flex items-center gap-2.5 border-b bg-card px-4 py-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
            <LogoIcon className="size-3.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold">Moment Studio</p>
            <p className="truncate text-[10px] text-muted-foreground">
              {typing ? "digitando..." : "online"}
            </p>
          </div>
        </div>

        <div className="absolute inset-x-0 top-[5.5rem] bottom-0 flex flex-col justify-end gap-2 p-3 pb-5">
          <AnimatePresence mode="popLayout" initial={false}>
            {typing ? (
              <motion.div
                key="typing"
                className="flex w-fit gap-1 rounded-2xl rounded-bl-sm bg-card px-3 py-3 shadow-xs"
                style={{ transformOrigin: "bottom left" }}
                {...popIn(reduce)}
              >
                {[0, 1, 2].map((dot) => (
                  <motion.span
                    key={dot}
                    className="size-1.5 rounded-full bg-muted-foreground"
                    animate={reduce ? undefined : { opacity: [0.3, 1, 0.3] }}
                    transition={{
                      duration: 0.9,
                      repeat: Infinity,
                      delay: dot * 0.15,
                    }}
                  />
                ))}
              </motion.div>
            ) : null}
            {message ? (
              <motion.div
                key="message"
                className="flex w-[90%] flex-col gap-2 rounded-2xl rounded-bl-sm bg-card px-3 py-2.5 text-xs leading-snug shadow-xs"
                style={{ transformOrigin: "bottom left" }}
                {...popIn(reduce)}
              >
                <p>Oi, Marina!</p>
                <p>
                  Passando para confirmar seu horário de quarta (30/09), às 14h.
                  É só tocar aqui:
                </p>
                <span className="relative flex items-center gap-2 rounded-lg bg-muted px-2 py-1.5">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-foreground text-background">
                    <HugeiconsIcon
                      icon={Tick02Icon}
                      className="size-3.5"
                      strokeWidth={3}
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[11px] font-medium">
                      Confirmar presença
                    </span>
                    <span className="block truncate text-[10px] text-muted-foreground">
                      moment · confirmar
                    </span>
                  </span>
                  {phase === PHASE.tapLink ? <Tap /> : null}
                </span>
                <span className="self-end text-[9px] text-muted-foreground tabular-nums">
                  09:12
                </span>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {page ? (
            <motion.div
              key="page"
              className="absolute inset-x-0 top-9 bottom-0 z-20 flex flex-col bg-background"
              initial={reduce ? false : { transform: "translateX(100%)" }}
              animate={{ transform: "translateX(0%)" }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1] }}
            >
              <div className="flex h-8 items-center justify-center border-b text-[10px] text-muted-foreground">
                moment · confirmar
              </div>
              <ConfirmPage phase={phase} />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  )
}

function ConfirmPage({ phase }: { phase: number }) {
  const reduce = useReducedMotion()
  const confirming = phase === PHASE.confirming
  const confirmed = phase >= PHASE.confirmed

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <AnimatePresence mode="wait" initial={false}>
        {confirmed ? (
          <motion.div
            key="done"
            className="flex flex-col items-center gap-4"
            initial={reduce ? false : { opacity: 0, transform: "scale(0.95)" }}
            animate={{ opacity: 1, transform: "scale(1)" }}
            transition={{ type: "spring", duration: 0.5, bounce: 0.2 }}
          >
            <span className="flex size-14 items-center justify-center rounded-full bg-foreground text-background">
              {/* Lucide's check path, so the stroke can trace itself in. */}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-6"
              >
                <motion.path
                  d="M20 6 9 17l-5-5"
                  initial={reduce ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{
                    duration: 0.35,
                    ease: easeOutStrong,
                    delay: 0.15,
                  }}
                />
              </svg>
            </span>
            <div className="space-y-1">
              <p className="text-base font-semibold tracking-tight">
                Horário confirmado
              </p>
              <p className="text-xs text-muted-foreground">
                Quarta-feira, 30 de setembro às 14:00
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="ask"
            className="flex w-full flex-col gap-6"
            exit={{
              opacity: 0,
              filter: "blur(3px)",
              transition: { duration: 0.15 },
            }}
          >
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Oi, Marina!</p>
              <p className="text-sm font-semibold tracking-tight">
                Quarta-feira, 30 de setembro
              </p>
              <p className="text-4xl font-semibold tracking-tight tabular-nums">
                14:00
              </p>
              <p className="text-[11px] text-muted-foreground">
                Avaliação inicial · Moment Studio
              </p>
            </div>
            <div className="space-y-2">
              <motion.span
                className="relative flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-primary text-xs font-medium text-primary-foreground"
                animate={
                  phase === PHASE.tapButton && !reduce
                    ? { transform: ["scale(1)", "scale(0.96)", "scale(1)"] }
                    : undefined
                }
                transition={{ duration: 0.25 }}
              >
                {confirming ? <Spinner className="size-3.5" /> : null}
                {confirming ? "Confirmando..." : "Confirmar presença"}
                {phase === PHASE.tapButton ? <Tap /> : null}
              </motion.span>
              <p className="text-[10px] text-muted-foreground">
                Confirme para avisar que você virá.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
