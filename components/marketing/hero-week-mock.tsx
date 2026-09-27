"use client"

import { useEffect, useRef, useState } from "react"
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react"
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import type { EventTone } from "@/lib/calendar/types"
import { cn } from "@/lib/utils"

import { MockButton, MockEvent, MockSurface, MockWeekday } from "./mock"
import { landTransition } from "./motion"

const FIRST_HOUR = 8
const HOURS = 10

const DAYS = [
  { label: "seg", day: 28 },
  { label: "ter", day: 29 },
  { label: "qua", day: 30, today: true },
  { label: "qui", day: 1 },
  { label: "sex", day: 2 },
]

type WeekEvent = {
  day: number
  start: number
  end: number
  title: string
  tone: EventTone
  /** Lands last and carries the fence the confirmation removes. */
  awaiting?: boolean
}

/**
 * A week already carrying a routine. The trades are deliberately mixed: a
 * salon, a music teacher, a consultant, a studio. The calendar does not care
 * what the appointment is for, and the week should say so before the copy.
 */
const EVENTS: WeekEvent[] = [
  { day: 0, start: 9, end: 10, title: "Corte e cor", tone: "rose" },
  {
    day: 0,
    start: 11,
    end: 12.5,
    title: "Reunião de alinhamento",
    tone: "meeting",
  },
  { day: 0, start: 14.5, end: 15.5, title: "Aula de violão", tone: "internal" },
  { day: 1, start: 8.5, end: 9.5, title: "Avaliação inicial", tone: "session" },
  {
    day: 1,
    start: 10,
    end: 11,
    title: "Manutenção · Loja Centro",
    tone: "hold",
  },
  { day: 1, start: 15, end: 16, title: "Sessão 3/8", tone: "session" },
  { day: 2, start: 9, end: 10, title: "Rafael Duarte", tone: "sage" },
  {
    day: 2,
    start: 10.5,
    end: 11.5,
    title: "Beatriz Nogueira",
    tone: "session",
  },
  { day: 2, start: 16, end: 17, title: "Fechamento do mês", tone: "internal" },
  {
    day: 3,
    start: 9.5,
    end: 11,
    title: "Consultoria · Tiago Lemos",
    tone: "meeting",
  },
  { day: 3, start: 13, end: 14, title: "Retorno", tone: "session" },
  { day: 4, start: 10, end: 12, title: "Ensaio fotográfico", tone: "internal" },
  { day: 4, start: 15, end: 15.75, title: "Sessão 4/8", tone: "session" },
  {
    day: 2,
    start: 14,
    end: 15,
    title: "Marina Cotrim",
    tone: "rose",
    awaiting: true,
  },
]

const NOW_HOUR = 11.25

function formatHour(hour: number) {
  const whole = Math.floor(hour)
  const minutes = Math.round((hour - whole) * 60)

  return `${String(whole).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}

function percent(hour: number) {
  return ((hour - FIRST_HOUR) / HOURS) * 100
}

/** Beyond the third column a phone runs out of room, so those days step out. */
function columnClassName(index: number) {
  return index >= 3 ? "hidden sm:block" : undefined
}

export function HeroWeekMock({ className }: { className?: string }) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.4 })
  const [settled, setSettled] = useState(false)
  // Reduced motion skips straight to the finished week.
  const confirmed = settled || Boolean(reduce)

  // The fence comes down a beat after the last block lands, so the eye reads
  // the confirmation as something that happened to the week, not part of it.
  useEffect(() => {
    if (reduce || !inView) {
      return
    }

    const timer = window.setTimeout(() => setSettled(true), 2800)

    return () => window.clearTimeout(timer)
  }, [inView, reduce])

  return (
    <MockSurface ref={ref} className={cn("flex flex-col", className)}>
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <MockButton variant="outline" size="xs">
          Hoje
        </MockButton>
        <span className="flex items-center text-muted-foreground">
          <ChevronLeftIcon className="size-3.5" />
          <ChevronRightIcon className="size-3.5" />
        </span>
        <span className="text-xs font-medium">28 set a 2 out</span>
        <span className="mx-auto hidden items-center gap-0.5 rounded-md bg-muted p-0.5 sm:flex">
          {["Dia", "Semana", "Mês"].map((view) => (
            <span
              key={view}
              className={cn(
                "rounded-[5px] px-2 py-0.5 text-[11px] font-medium",
                view === "Semana"
                  ? "bg-background text-foreground shadow-xs ring-1 ring-border"
                  : "text-muted-foreground"
              )}
            >
              {view}
            </span>
          ))}
        </span>
        <MockButton size="xs" className="ml-auto sm:ml-0">
          Novo evento
        </MockButton>
      </div>

      <div className="flex border-b">
        <span className="w-10 shrink-0 border-r border-border/40" />
        <div className="grid flex-1 grid-cols-3 sm:grid-cols-5">
          {DAYS.map((day, index) => (
            <MockWeekday
              key={day.label}
              label={day.label}
              day={day.day}
              today={day.today}
              className={cn(
                "h-11 border-l",
                day.today && "bg-muted/30",
                columnClassName(index)
              )}
            />
          ))}
        </div>
      </div>

      <div className="relative flex flex-1">
        <div className="relative w-10 shrink-0 border-r border-border/40">
          {Array.from({ length: HOURS }, (_, index) => (
            <span
              key={index}
              className="absolute right-1.5 -translate-y-1/2 font-mono text-[9px] text-muted-foreground tabular-nums"
              style={{ top: `${(index / HOURS) * 100}%` }}
            >
              {index === 0 ? null : formatHour(FIRST_HOUR + index)}
            </span>
          ))}
          <span
            className="absolute right-1.5 z-20 -translate-y-1/2 rounded-sm bg-background/80 px-1 font-mono text-[9px] font-medium text-calendar-now tabular-nums"
            style={{ top: `${percent(NOW_HOUR)}%` }}
          >
            {formatHour(NOW_HOUR)}
          </span>
        </div>

        <div className="relative isolate flex-1">
          <div className="absolute inset-0">
            {Array.from({ length: HOURS }, (_, index) => (
              <div
                key={index}
                className="border-t border-border/70"
                style={{ height: `${100 / HOURS}%` }}
              />
            ))}
          </div>

          <div className="absolute inset-0 grid grid-cols-3 sm:grid-cols-5">
            {DAYS.map((day, dayIndex) => (
              <div
                key={day.label}
                className={cn(
                  "relative border-l",
                  day.today && "bg-muted/30",
                  columnClassName(dayIndex)
                )}
              >
                {EVENTS.map((event, index) => {
                  if (event.day !== dayIndex) {
                    return null
                  }

                  const isAwaiting = Boolean(event.awaiting)
                  const delay = isAwaiting ? 1.5 : 0.55 + index * 0.055

                  return (
                    <motion.div
                      key={event.title}
                      className="absolute inset-x-[3px]"
                      style={{
                        top: `${percent(event.start)}%`,
                        height: `${((event.end - event.start) / HOURS) * 100}%`,
                      }}
                      initial={
                        reduce
                          ? false
                          : { opacity: 0, transform: "scale(0.94)" }
                      }
                      animate={
                        inView || reduce
                          ? { opacity: 1, transform: "scale(1)" }
                          : undefined
                      }
                      transition={{ ...landTransition, delay }}
                    >
                      <MockEvent
                        tone={event.tone}
                        title={event.title}
                        time={`${formatHour(event.start)} - ${formatHour(event.end)}`}
                        unconfirmed={isAwaiting && !confirmed}
                        compact={event.end - event.start < 0.9}
                        className="h-full transition-[outline-color] duration-300"
                      />
                      {isAwaiting ? (
                        <AnimatePresence>
                          {confirmed ? (
                            <motion.span
                              key="confirmed"
                              className="absolute -top-2 -right-1 z-10 inline-flex items-center gap-1 rounded-full bg-foreground py-0.5 pr-2 pl-1.5 text-[9px] font-medium text-background shadow-sm"
                              initial={
                                reduce
                                  ? false
                                  : { opacity: 0, transform: "scale(0.9)" }
                              }
                              animate={{ opacity: 1, transform: "scale(1)" }}
                              transition={landTransition}
                            >
                              <CheckIcon className="size-2.5" strokeWidth={3} />
                              Confirmado pelo cliente
                            </motion.span>
                          ) : null}
                        </AnimatePresence>
                      ) : null}
                    </motion.div>
                  )
                })}
              </div>
            ))}
          </div>

          {/* The now line drifts forward over two minutes: too slow to watch,
              just fast enough that a second glance finds it somewhere else. */}
          <motion.div
            className="pointer-events-none absolute inset-x-0 z-20"
            style={{ top: `${percent(NOW_HOUR)}%` }}
            animate={
              reduce
                ? undefined
                : { transform: ["translateY(0px)", "translateY(18px)"] }
            }
            transition={{ duration: 120, ease: "linear" }}
          >
            <div className="relative h-px bg-calendar-now">
              <span className="absolute top-1/2 left-0 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-calendar-now" />
            </div>
          </motion.div>
        </div>
      </div>
    </MockSurface>
  )
}
