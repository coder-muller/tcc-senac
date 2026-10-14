"use client"

import { AnimatePresence, motion, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

import { MockAvatar, MockButton, MockEvent, MockKbd } from "./mock"
import { landTransition, popIn, riseIn } from "./motion"
import { useSequence } from "./use-sequence"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  File01Icon,
  AttachmentIcon,
  SearchIcon,
  PrinterIcon,
  Upload04Icon,
  UserAdd01Icon,
} from "@hugeicons/core-free-icons"

type FeatureMockProps = {
  active: boolean
}

const SESSIONS = [
  { number: 1, day: "qua, 30 set" },
  { number: 2, day: "qua, 7 out" },
  { number: 3, day: "qua, 14 out" },
  { number: 4, day: "qua, 21 out" },
]
const PACKAGE_MARKS = [900] as const

/** Eight sessions, one package: the third one gets paid while you watch. */
export function PackageMock({ active }: FeatureMockProps) {
  const reduce = useReducedMotion()
  const phase = useSequence(PACKAGE_MARKS, active)
  const paidCount = phase >= 1 ? 3 : 2

  return (
    <div className="flex flex-col gap-3 rounded-t-xl border border-b-0 bg-card p-4 shadow-xs">
      <div className="flex items-center gap-3">
        <MockAvatar name="Marina" tone="session" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">Pacote out/2026</p>
          <p className="truncate text-xs text-muted-foreground">
            Marina Cotrim · 8 sessões
          </p>
        </div>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={paidCount}
              className="inline-block"
              {...riseIn(reduce)}
            >
              {paidCount}/8 pagas
            </motion.span>
          </AnimatePresence>
        </span>
      </div>

      <div className="grid grid-cols-8 gap-1">
        {Array.from({ length: 8 }, (_, index) => (
          <span
            key={index}
            data-event-tone="session"
            className="relative h-1.5 overflow-hidden rounded-full bg-(--event-accent)/15"
          >
            <motion.span
              className="absolute inset-0 origin-left rounded-full bg-(--event-accent)"
              initial={false}
              animate={{
                transform: index < paidCount ? "scaleX(1)" : "scaleX(0)",
              }}
              transition={{ ...landTransition, delay: reduce ? 0 : 0.05 }}
            />
          </span>
        ))}
      </div>

      <ul className="flex flex-col gap-1">
        {SESSIONS.map((session) => {
          const paid = session.number <= paidCount

          return (
            <li
              key={session.number}
              className="flex items-center gap-3 rounded-md px-2 py-1.5 text-xs"
            >
              <span className="w-20 shrink-0 font-medium">
                Sessão {session.number}/8
              </span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">
                {session.day} · 14:00
              </span>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={paid ? "paid" : "open"}
                  data-event-tone="session"
                  className={cn(
                    "rounded-md px-1.5 py-1 text-[10px] leading-none font-medium",
                    paid
                      ? "bg-(--event-accent)/15 text-(--event-fg)"
                      : "bg-muted text-muted-foreground"
                  )}
                  {...popIn(reduce)}
                >
                  {paid ? "Paga" : "Em aberto"}
                </motion.span>
              </AnimatePresence>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

const WAITING_MARKS = [2500, 5000, 7500] as const

/** The wait ticks up a minute at a time; the button is what ends it. */
export function WaitingMock({ active }: FeatureMockProps) {
  const reduce = useReducedMotion()
  const phase = useSequence(WAITING_MARKS, active, { loopAfter: 2500 })
  const minutes = 12 + Math.min(phase, 3)

  return (
    <div className="flex flex-col gap-2">
      <div className="flex min-h-11 items-center gap-3 rounded-lg bg-[color-mix(in_oklch,var(--calendar-waiting)_12%,var(--card))] px-3 py-2 shadow-[inset_0_0_0_1px] shadow-calendar-waiting/30">
        <span className="w-10 shrink-0 font-mono text-xs font-medium text-calendar-waiting tabular-nums">
          10:30
        </span>
        <span className="w-0.5 self-stretch rounded-full bg-calendar-waiting" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">
            Rafael Duarte
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            Revisão do projeto
          </span>
        </span>
        <span className="shrink-0 rounded-md bg-calendar-waiting/15 px-2 py-0.5 text-[11px] font-medium text-calendar-waiting tabular-nums">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={minutes}
              className="inline-block"
              {...riseIn(reduce)}
            >
              há {minutes} min
            </motion.span>
          </AnimatePresence>
        </span>
      </div>
      <div className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2">
        <span className="w-10 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
          11:00
        </span>
        <span
          data-event-tone="sage"
          className="w-0.5 self-stretch rounded-full bg-(--event-accent)"
        />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          Ana Lúcia Brandão
        </span>
        <span className="inline-flex h-7 items-center rounded-md bg-calendar-waiting/15 px-2.5 text-xs font-medium text-calendar-waiting">
          Atendido
        </span>
      </div>
    </div>
  )
}

const QUERY = "mari"
const SEARCH_MARKS = [300, 450, 600, 750, 1050] as const

const RESULTS = [
  { group: "Clientes", label: "Marina Cotrim", meta: "(11) 98213-4471" },
  { group: "Eventos", label: "Avaliação inicial", meta: "qua, 30 set · 14:00" },
  { group: "Transações", label: "Avaliação inicial", meta: "Pix · R$ 180,00" },
]

/** The finder, typed one letter at a time, then the seven kinds answering. */
export function SearchMock({ active }: FeatureMockProps) {
  const reduce = useReducedMotion()
  const phase = useSequence(SEARCH_MARKS, active)
  const typed = QUERY.slice(0, Math.min(phase, QUERY.length))
  const showResults = phase >= 5

  return (
    <div className="flex flex-col rounded-t-xl border border-b-0 bg-popover shadow-md">
      <div className="flex items-center gap-2 border-b px-3 py-2.5">
        <HugeiconsIcon
          icon={SearchIcon}
          strokeWidth={2}
          className="size-3.5 shrink-0 text-muted-foreground"
        />
        <span className="flex-1 text-sm">
          {typed ? (
            typed
          ) : (
            <span className="text-muted-foreground">Buscar no Moment...</span>
          )}
          {!reduce && phase < 5 ? (
            <span className="ml-px inline-block h-3.5 w-px animate-pulse bg-foreground align-middle" />
          ) : null}
        </span>
        <span className="flex items-center gap-1">
          <MockKbd>F</MockKbd>
          <MockKbd>⌘K</MockKbd>
        </span>
      </div>
      <div className="flex flex-col gap-1 p-1.5">
        <AnimatePresence>
          {showResults
            ? RESULTS.map((result, index) => (
                <motion.div
                  key={result.group}
                  className="flex flex-col"
                  {...riseIn(reduce, index * 0.07)}
                >
                  <span className="px-2 pt-1 pb-0.5 text-[10px] font-medium text-muted-foreground">
                    {result.group}
                  </span>
                  <span
                    className={cn(
                      "flex items-center gap-2 rounded-sm px-2 py-1.5 text-xs",
                      index === 0 && "bg-accent"
                    )}
                  >
                    <span className="font-medium">{result.label}</span>
                    <span className="ml-auto truncate text-muted-foreground">
                      {result.meta}
                    </span>
                  </span>
                </motion.div>
              ))
            : null}
        </AnimatePresence>
      </div>
    </div>
  )
}

const ANAMNESIS_MARKS = [
  500, 1100, 1500, 1650, 1800, 1950, 2100, 2250, 2400,
] as const
const DETAIL = "Dipirona"

function YesNo({ value }: { value: "yes" | "no" | null }) {
  return (
    <span className="flex shrink-0 -space-x-px">
      {(["Sim", "Não"] as const).map((label, index) => {
        const checked =
          (index === 0 && value === "yes") || (index === 1 && value === "no")

        return (
          <span
            key={label}
            className={cn(
              "inline-flex h-6 items-center border px-3 text-[11px] font-medium transition-colors duration-150",
              index === 0 ? "rounded-l-md" : "rounded-r-md",
              checked
                ? "bg-accent text-accent-foreground"
                : "bg-background text-muted-foreground"
            )}
          >
            {label}
          </span>
        )
      })}
    </span>
  )
}

/** Questions get answered in order; a yes with detail grows its own line. */
export function AnamnesisMock({ active }: FeatureMockProps) {
  const reduce = useReducedMotion()
  const phase = useSequence(ANAMNESIS_MARKS, active)
  const first = phase >= 1 ? "no" : null
  const second = phase >= 2 ? "yes" : null
  const detail = phase >= 3 ? DETAIL.slice(0, phase - 2) : ""

  return (
    <div className="flex flex-col rounded-t-xl border border-b-0 bg-card shadow-xs">
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <span className="text-sm font-medium">Histórico de saúde</span>
        <span className="flex items-center gap-1.5">
          <MockButton variant="outline" size="xs">
            <HugeiconsIcon icon={PrinterIcon} strokeWidth={2} />
            Imprimir
          </MockButton>
          <MockButton size="xs">Salvar</MockButton>
        </span>
      </div>
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs">Já fez este procedimento antes?</span>
          <YesNo value={first} />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs">Tem alguma alergia?</span>
            <YesNo value={second} />
          </div>
          <AnimatePresence>
            {second === "yes" ? (
              <motion.span
                key="detail"
                className="flex h-8 items-center rounded-md border bg-background px-2.5 text-xs shadow-xs"
                {...riseIn(reduce)}
              >
                {detail || <span className="text-muted-foreground">Qual?</span>}
                {!reduce && detail.length < DETAIL.length ? (
                  <span className="ml-px inline-block h-3.5 w-px animate-pulse bg-foreground" />
                ) : null}
              </motion.span>
            ) : null}
          </AnimatePresence>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs">Usa algum medicamento contínuo?</span>
          <YesNo value={null} />
        </div>
      </div>
    </div>
  )
}

const DOCUMENTS_MARKS = [600, 1400] as const

/** A file lands in the dropzone, then the note that refers to it. */
export function DocumentsMock({ active }: FeatureMockProps) {
  const reduce = useReducedMotion()
  const phase = useSequence(DOCUMENTS_MARKS, active)
  const dropped = phase >= 1
  const noted = phase >= 2

  return (
    <div className="flex flex-col gap-2.5">
      <div className="relative flex h-16 items-center justify-center overflow-hidden rounded-lg border border-dashed bg-background/60 text-xs text-muted-foreground">
        <AnimatePresence mode="wait" initial={false}>
          {dropped ? (
            <motion.span
              key="file"
              className="flex items-center gap-2 rounded-md bg-card px-2.5 py-1.5 text-foreground shadow-xs ring-1 ring-border"
              initial={
                reduce
                  ? false
                  : { opacity: 0, transform: "translateY(-14px) scale(0.96)" }
              }
              animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
              exit={{ opacity: 0 }}
              transition={landTransition}
            >
              <HugeiconsIcon
                icon={File01Icon}
                strokeWidth={2}
                className="size-3.5 text-muted-foreground"
              />
              <span className="font-medium">contrato-marina.pdf</span>
              <span className="text-muted-foreground">240 KB</span>
            </motion.span>
          ) : (
            <motion.span
              key="hint"
              className="flex items-center gap-1.5"
              exit={{ opacity: 0 }}
            >
              <HugeiconsIcon
                icon={Upload04Icon}
                strokeWidth={2}
                className="size-3.5"
              />
              Solte o arquivo aqui
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {noted ? (
          <motion.div
            key="note"
            className="flex gap-3 rounded-lg bg-card p-3 shadow-xs ring-1 ring-border"
            {...riseIn(reduce)}
          >
            <span className="shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums">
              30 set
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs leading-snug">
                Primeira avaliação. Retorno em duas semanas.
              </p>
              <span className="mt-1.5 inline-flex items-center gap-1 rounded-sm bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                <HugeiconsIcon
                  icon={AttachmentIcon}
                  strokeWidth={2}
                  className="size-2.5"
                />
                contrato-marina.pdf
              </span>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

const MEMBERS = [
  { name: "Você", role: "Proprietário" },
  { name: "Camila Freitas", role: "Administrador" },
  { name: "João Pedro Assis", role: "Membro" },
]

/** The team, one row after another, and the button that grows it. */
export function TeamMock({ active }: FeatureMockProps) {
  const reduce = useReducedMotion()

  return (
    <div className="flex flex-col gap-1.5">
      {MEMBERS.map((member, index) => (
        <motion.div
          key={member.name}
          className="flex items-center gap-2.5 rounded-lg bg-card px-3 py-2 shadow-xs ring-1 ring-border"
          initial={
            reduce ? false : { opacity: 0, transform: "translateY(8px)" }
          }
          animate={
            active || reduce
              ? { opacity: 1, transform: "translateY(0px)" }
              : undefined
          }
          transition={{ ...landTransition, delay: 0.15 + index * 0.08 }}
        >
          <MockAvatar name={member.name} className="size-6 text-[10px]" />
          <span className="min-w-0 flex-1 truncate text-xs font-medium">
            {member.name}
          </span>
          <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
            {member.role}
          </span>
        </motion.div>
      ))}
      <motion.div
        className="mt-1 self-start"
        initial={reduce ? false : { opacity: 0 }}
        animate={active || reduce ? { opacity: 1 } : undefined}
        transition={{ ...landTransition, delay: 0.5 }}
      >
        <MockButton variant="outline" size="xs">
          <HugeiconsIcon icon={UserAdd01Icon} strokeWidth={2} />
          Convidar membro
        </MockButton>
      </motion.div>
    </div>
  )
}

const REALTIME_MARKS = [600, 950] as const

function MiniCalendar({ landed }: { landed: boolean }) {
  const reduce = useReducedMotion()

  return (
    <div className="relative flex h-28 flex-1 overflow-hidden rounded-lg border bg-card shadow-xs">
      <div className="w-6 shrink-0 border-r border-border/40" />
      <div className="relative flex-1">
        {[0, 1, 2, 3].map((line) => (
          <span
            key={line}
            className="absolute inset-x-0 border-t border-border/70"
            style={{ top: `${line * 25}%` }}
          />
        ))}
        <MockEvent
          tone="hold"
          title="Reunião"
          compact
          className="absolute inset-x-1 top-[8%] h-[18%]"
        />
        <AnimatePresence>
          {landed ? (
            <motion.div
              key="new"
              className="absolute inset-x-1 top-[38%] h-[30%]"
              {...popIn(reduce)}
            >
              <MockEvent
                tone="sage"
                title="Ana Lúcia"
                time="11:00 - 11:45"
                className="h-full"
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  )
}

/** Two tabs of the same calendar: the block lands in one, then the other. */
export function RealtimeMock({ active }: FeatureMockProps) {
  const phase = useSequence(REALTIME_MARKS, active, { loopAfter: 2600 })

  return (
    <div className="flex items-stretch gap-2">
      <MiniCalendar landed={phase >= 1} />
      <MiniCalendar landed={phase >= 2} />
    </div>
  )
}
