"use client"

import { useRef } from "react"
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react"
import { ArrowDownIcon, ArrowRightIcon, CheckIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Spinner } from "@/components/ui/spinner"
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon"

import { MockAvatar, MockButton, MockEvent, MockSurface } from "./mock"
import { landTransition, popIn, riseIn } from "./motion"
import { useSequence } from "./use-sequence"

/**
 * Phase by phase: Enviar is pressed, the message lands on WhatsApp in the
 * three blocks the real template uses, the client opens the page and taps
 * Confirmar presença, and the dashboard row and the calendar block both
 * learn about it. Then it plays again.
 */
const MARKS = [600, 1100, 1600, 2100, 3000, 4200, 4900] as const

const ROWS = [
  { time: "09:00", name: "Rafael Duarte", confirmed: true },
  { time: "14:00", name: "Marina Cotrim", confirmed: false, live: true },
  { time: "16:00", name: "Beatriz Nogueira", confirmed: false },
]

function Connector() {
  return (
    <span
      aria-hidden
      className="flex items-center justify-center text-muted-foreground/60 lg:h-full"
    >
      <ArrowDownIcon className="size-4 lg:hidden" />
      <ArrowRightIcon className="hidden size-4 lg:block" />
    </span>
  )
}

export function ConfirmationDemo({ className }: { className?: string }) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { amount: 0.35 })
  const phase = useSequence(MARKS, inView, { loopAfter: 3600 })

  const pressed = phase >= 1 && phase < 2
  const greeting = phase >= 2
  const schedule = phase >= 3
  const link = phase >= 4
  const opened = phase >= 5
  const confirming = phase === 6
  const confirmed = phase >= 7
  const pending = confirmed ? 1 : 2

  return (
    <div
      ref={ref}
      className={cn(
        "grid grid-cols-1 gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1fr] lg:items-stretch",
        className
      )}
    >
      <MockSurface className="flex flex-col">
        <div className="flex items-center gap-2 px-4 py-3">
          <span className="font-heading text-sm font-medium">
            Confirmações de hoje
          </span>
          <span className="ml-auto text-xs tabular-nums">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={pending}
                className="inline-block text-muted-foreground"
                {...riseIn(reduce)}
              >
                {pending === 1 ? "1 pendente" : "2 pendentes"}
              </motion.span>
            </AnimatePresence>
          </span>
        </div>
        <ul className="flex flex-col gap-1.5 border-t p-2">
          {ROWS.map((row) => {
            const done = row.confirmed || (row.live && confirmed)

            return (
              <li
                key={row.name}
                className="flex min-h-9 items-center gap-3 rounded-md bg-muted/50 px-3 py-1.5"
              >
                <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                  {row.time}
                </span>
                <span className="min-w-0 flex-1 truncate text-xs font-medium">
                  {row.name}
                </span>
                <AnimatePresence mode="popLayout" initial={false}>
                  {done ? (
                    <motion.span
                      key="done"
                      className="flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground"
                      {...popIn(reduce)}
                    >
                      <CheckIcon className="size-3" />
                      Confirmado
                    </motion.span>
                  ) : (
                    <motion.span
                      key="send"
                      className="shrink-0"
                      animate={
                        row.live && pressed && !reduce
                          ? { transform: "scale(0.94)" }
                          : { transform: "scale(1)" }
                      }
                      transition={{ duration: 0.12 }}
                      exit={{ opacity: 0, transform: "scale(0.96)" }}
                    >
                      <MockButton variant="outline" size="xs">
                        <WhatsAppIcon className="size-3" />
                        Enviar
                      </MockButton>
                    </motion.span>
                  )}
                </AnimatePresence>
              </li>
            )
          })}
        </ul>
        <div className="mt-auto border-t px-4 py-3">
          <p className="mb-2 text-[10px] font-medium tracking-wide text-muted-foreground">
            Na agenda
          </p>
          <MockEvent
            tone="rose"
            title="Marina Cotrim"
            time="14:00 - 15:00"
            unconfirmed={!confirmed}
            className="h-11 transition-[outline-color] duration-300"
          />
        </div>
      </MockSurface>

      <Connector />

      <MockSurface className="flex flex-col bg-muted/40">
        <div className="flex items-center gap-2.5 border-b bg-card px-4 py-2.5">
          <MockAvatar name="Marina" tone="rose" />
          <div className="min-w-0">
            <p className="truncate text-xs font-medium">Marina Cotrim</p>
            <p className="truncate text-[10px] text-muted-foreground">
              WhatsApp
            </p>
          </div>
        </div>
        <div className="flex flex-1 flex-col justify-end gap-1.5 p-3">
          <AnimatePresence>
            {greeting ? (
              <motion.div
                key="bubble"
                className="ml-auto flex w-[88%] flex-col gap-2 rounded-xl rounded-br-sm bg-[oklch(0.94_0.05_145)] px-3 py-2 text-xs leading-snug text-[oklch(0.25_0.03_145)] dark:bg-[oklch(0.32_0.05_145)] dark:text-[oklch(0.94_0.02_145)]"
                {...popIn(reduce)}
              >
                <p>Oi, Marina!</p>
                <AnimatePresence>
                  {schedule ? (
                    <motion.p key="schedule" {...riseIn(reduce)}>
                      Passando para confirmar seu horário de quarta (30/09), às
                      14h.
                    </motion.p>
                  ) : null}
                </AnimatePresence>
                <AnimatePresence>
                  {link ? (
                    <motion.div
                      key="link"
                      className="flex flex-col gap-1.5"
                      {...riseIn(reduce)}
                    >
                      <p>É só tocar aqui:</p>
                      <span className="flex items-center gap-2 rounded-md bg-black/6 px-2 py-1.5 dark:bg-white/8">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded bg-foreground text-background">
                          <CheckIcon className="size-3" strokeWidth={3} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[11px] font-medium">
                            Confirmar presença
                          </span>
                          <span className="block truncate text-[10px] opacity-70">
                            moment · /confirmar/8fq2…
                          </span>
                        </span>
                      </span>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
                <span className="self-end text-[9px] tabular-nums opacity-60">
                  09:12
                </span>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </MockSurface>

      <Connector />

      <MockSurface
        className={cn(
          "flex flex-col items-center justify-center bg-background p-6 transition-opacity duration-300 ease-out-strong",
          opened || reduce ? "opacity-100" : "opacity-40"
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          {confirmed ? (
            <motion.div
              key="confirmed"
              className="flex flex-col items-center gap-4 text-center"
              initial={
                reduce ? false : { opacity: 0, transform: "scale(0.95)" }
              }
              animate={{ opacity: 1, transform: "scale(1)" }}
              exit={{ opacity: 0 }}
              transition={{ ...landTransition, duration: 0.4 }}
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-foreground text-background">
                <CheckIcon className="size-4" strokeWidth={2.5} />
              </span>
              <div className="space-y-1">
                <p className="font-heading text-base font-semibold tracking-tight">
                  Horário confirmado
                </p>
                <p className="text-xs text-muted-foreground">
                  Quarta-feira, 30 de setembro às 14:00
                </p>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Você já pode fechar esta página.
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="ask"
              className="flex w-full max-w-[13rem] flex-col gap-5 text-center"
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Oi, Marina!</p>
                <p className="font-heading text-base font-semibold tracking-tight text-balance">
                  Quarta-feira, 30 de setembro
                </p>
                <p className="font-heading text-3xl font-semibold tracking-tight tabular-nums">
                  14:00
                </p>
              </div>
              <div className="space-y-2">
                <motion.span
                  className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-primary text-xs font-medium text-primary-foreground"
                  animate={
                    confirming && !reduce
                      ? { transform: ["scale(1)", "scale(0.97)", "scale(1)"] }
                      : undefined
                  }
                  transition={{ duration: 0.24 }}
                >
                  {confirming ? <Spinner className="size-3.5" /> : null}
                  {confirming ? "Confirmando..." : "Confirmar presença"}
                </motion.span>
                <p className="text-[10px] text-muted-foreground">
                  Confirme para avisar que você virá.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </MockSurface>
    </div>
  )
}
