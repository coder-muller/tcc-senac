"use client"

import { useEffect, useRef } from "react"
import {
  animate,
  AnimatePresence,
  motion,
  useReducedMotion,
  type Transition,
} from "motion/react"
import { formatBRL } from "@/lib/formatters"
import { cn } from "@/lib/utils"

import { MockAvatar, MockButton, MockEvent } from "./mock"
import { easeOutStrong, popIn } from "./motion"
import { HugeiconsIcon } from "@hugeicons/react"
import { EditIcon } from "@hugeicons/core-free-icons"

type Box = { top: string; left: string; width: string; height: string }

/**
 * Where the one block sits in each place. The scenes are drawn on the same
 * percentages, so the block always lands in a slot made for it.
 */
const BLOCK: Box[] = [
  { top: "60%", left: "10%", width: "80%", height: "13%" },
  { top: "33.5%", left: "22%", width: "72%", height: "18.5%" },
  { top: "41%", left: "10%", width: "80%", height: "13%" },
]

const REVENUE_BEFORE = 8460
const PAYMENT = 180

/** A settle with weight: the block travels, it does not teleport. */
const travel: Transition = { type: "spring", duration: 0.8, bounce: 0.12 }

const sceneMotion = {
  initial: { opacity: 0, transform: "scale(0.98)", filter: "blur(6px)" },
  animate: { opacity: 1, transform: "scale(1)", filter: "blur(0px)" },
  exit: {
    opacity: 0,
    transform: "scale(0.98)",
    filter: "blur(6px)",
    transition: { duration: 0.25, ease: easeOutStrong },
  },
  transition: { duration: 0.5, ease: easeOutStrong, delay: 0.1 },
} as const

type FlowStageProps = {
  step: number
  className?: string
}

/**
 * The customer's sheet, the day's column, the month's ledger. Each place
 * fades in around the block; the block itself never leaves the stage, it
 * only moves and changes what it says.
 */
export function FlowStage({ step, className }: FlowStageProps) {
  const reduce = useReducedMotion()
  const box = BLOCK[step]!

  return (
    <div aria-hidden className={cn("relative isolate", className)}>
      <AnimatePresence initial={false}>
        {step === 0 ? <CustomerScene key="customer" reduce={reduce} /> : null}
        {step === 1 ? <DayScene key="day" reduce={reduce} /> : null}
        {step === 2 ? <LedgerScene key="ledger" reduce={reduce} /> : null}
      </AnimatePresence>

      <motion.div
        layout
        data-event-tone="rose"
        className="absolute z-10 overflow-hidden rounded-md bg-(--event-bg) text-(--event-fg) shadow-[0_1px_2px_-1px_oklch(0_0_0/0.1),0_10px_24px_-14px_oklch(0_0_0/0.3)]"
        style={box}
        transition={reduce ? { duration: 0 } : travel}
      >
        <motion.span
          layout
          className="absolute inset-y-0 left-0 w-0.5 bg-(--event-accent)"
        />
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={step}
            layout
            className="flex h-full items-center gap-3 pr-3 pl-3.5"
            initial={reduce ? false : { opacity: 0, filter: "blur(3px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{
              opacity: 0,
              filter: "blur(3px)",
              transition: { duration: 0.12 },
            }}
            transition={{ duration: 0.3, delay: 0.25 }}
          >
            <BlockContent step={step} />
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* Above the block, not inside the day's scene: a scene is its own
          layer, and the block sits over every scene. The client walks in a
          moment after the block lands. */}
      <AnimatePresence>
        {step === 1 ? (
          <motion.span
            key="waiting"
            className="absolute z-20 inline-flex items-center gap-1.5 rounded-full border bg-background py-1 pr-2.5 pl-2 text-[11px] font-medium shadow-sm"
            style={{ top: "27%", right: "4%" }}
            {...popIn(reduce, 1.1)}
          >
            <span className="size-1.5 rounded-full bg-calendar-waiting" />
            Aguardando há 2 min
          </motion.span>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

function BlockContent({ step }: { step: number }) {
  if (step === 0) {
    return (
      <>
        <span className="w-16 shrink-0 text-xs opacity-70 sm:w-20">
          qua, 30 set
        </span>
        <span className="shrink-0 font-mono text-xs tabular-nums">14:00</span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          Avaliação inicial
        </span>
      </>
    )
  }

  if (step === 1) {
    return (
      <span className="flex min-w-0 flex-col self-start pt-2">
        <span className="truncate text-sm font-medium">Marina Cotrim</span>
        <span className="truncate text-xs opacity-70">14:00 - 15:00</span>
      </span>
    )
  }

  return (
    <>
      <span className="min-w-0 flex-1 truncate text-sm">
        <span className="font-medium">Avaliação inicial</span>
        <span className="opacity-70"> · Pix</span>
      </span>
      <span className="shrink-0 font-mono text-sm font-medium tabular-nums">
        + {formatBRL(PAYMENT)}
      </span>
    </>
  )
}

type SceneProps = { reduce: boolean | null }

/**
 * A card behind the block. Its children are placed on the stage's own
 * percentages, not the card's, so they share coordinates with `BLOCK`.
 */
function Scene({
  reduce,
  children,
}: SceneProps & { children: React.ReactNode }) {
  return (
    <motion.div
      className="absolute inset-0"
      {...sceneMotion}
      initial={reduce ? false : sceneMotion.initial}
    >
      <div className="absolute inset-x-0 inset-y-[6%] rounded-2xl border bg-card shadow-[0_1px_2px_-1px_oklch(0_0_0/0.1),0_16px_40px_-24px_oklch(0_0_0/0.25)]" />
      {children}
    </motion.div>
  )
}

function At({
  top,
  className,
  children,
}: {
  top: string
  className?: string
  children?: React.ReactNode
}) {
  return (
    <div className={cn("absolute inset-x-[10%]", className)} style={{ top }}>
      {children}
    </div>
  )
}

function CustomerScene({ reduce }: SceneProps) {
  return (
    <Scene reduce={reduce}>
      <At top="13%" className="flex items-center gap-3">
        <MockAvatar name="Marina" tone="rose" className="size-10 text-sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold sm:text-base">
            Marina Cotrim
          </p>
          <p className="truncate text-xs text-muted-foreground">
            (11) 98213-4471
          </p>
        </div>
        <MockButton variant="outline" size="xs">
          <HugeiconsIcon icon={EditIcon} strokeWidth={2} />
          Editar
        </MockButton>
      </At>

      <At top="34%" className="flex gap-4 border-b text-xs">
        {["Agenda", "Pagamentos", "Documentos"].map((tab, index) => (
          <span
            key={tab}
            className={cn(
              "relative pb-2",
              index === 0
                ? "font-medium text-foreground"
                : "text-muted-foreground"
            )}
          >
            {tab}
            {index === 0 ? (
              <span className="absolute inset-x-0 -bottom-px h-px bg-foreground" />
            ) : null}
          </span>
        ))}
      </At>

      <At top="50%" className="text-[11px] font-medium text-muted-foreground">
        Próximos horários
      </At>

      <At
        top="76%"
        className="flex h-[13%] items-center gap-3 rounded-md bg-muted/60 px-3.5 text-muted-foreground"
      >
        <span className="w-16 shrink-0 text-xs sm:w-20">sex, 9 out</span>
        <span className="shrink-0 font-mono text-xs tabular-nums">14:00</span>
        <span className="min-w-0 flex-1 truncate text-sm">Retorno</span>
      </At>
    </Scene>
  )
}

const DAY_HOURS = [13, 14, 15, 16, 17]

/** Hour lines at 12%, 32.5%, 53%, 73.5% and 94% of the stage. */
function hourTop(index: number) {
  return 12 + index * 20.5
}

function DayScene({ reduce }: SceneProps) {
  return (
    <motion.div
      className="absolute inset-0"
      {...sceneMotion}
      initial={reduce ? false : sceneMotion.initial}
    >
      <div className="absolute top-0 left-[22%] flex h-[10%] items-center gap-2">
        <span className="text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
          qua
        </span>
        <span className="flex size-6 items-center justify-center rounded-full bg-foreground text-xs font-medium text-background tabular-nums">
          30
        </span>
      </div>

      {DAY_HOURS.map((hour, index) => (
        <div
          key={hour}
          className="absolute right-0 left-0 flex -translate-y-1/2 items-center"
          style={{ top: `${hourTop(index)}%` }}
        >
          <span className="w-[18%] pr-3 text-right font-mono text-[10px] text-muted-foreground tabular-nums">
            {hour}:00
          </span>
          <span className="h-px flex-1 bg-border" />
        </div>
      ))}

      <div
        className="absolute"
        style={{ top: "13%", left: "22%", width: "72%", height: "14%" }}
      >
        <MockEvent
          tone="sage"
          title="Rafael Duarte"
          compact
          className="h-full opacity-60"
        />
      </div>
      <div
        className="absolute"
        style={{ top: "74.5%", left: "22%", width: "72%", height: "18.5%" }}
      >
        <MockEvent
          tone="session"
          title="Sessão 4/8"
          time="16:00 - 17:00"
          className="h-full opacity-60"
        />
      </div>
    </motion.div>
  )
}

function LedgerScene({ reduce }: SceneProps) {
  return (
    <Scene reduce={reduce}>
      <At top="13%" className="flex items-baseline justify-between">
        <span className="text-sm font-semibold sm:text-base">Finanças</span>
        <span className="text-xs text-muted-foreground">outubro</span>
      </At>

      <At
        top="25%"
        className="flex h-[13%] items-center gap-3 rounded-md bg-muted/60 px-3.5"
      >
        <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
          Aluguel do espaço
        </span>
        <span className="shrink-0 font-mono text-sm text-muted-foreground tabular-nums">
          - {formatBRL(1800)}
        </span>
      </At>

      <At top="62%" className="h-px bg-border" />

      <At top="67%" className="flex flex-col gap-0.5">
        <span className="text-xs text-muted-foreground">Receita do mês</span>
        <Revenue reduce={reduce} />
      </At>
    </Scene>
  )
}

/** The month's revenue taking the payment in, a beat after it lands. */
function Revenue({ reduce }: SceneProps) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const node = ref.current

    if (!node || reduce) {
      return
    }

    const controls = animate(REVENUE_BEFORE, REVENUE_BEFORE + PAYMENT, {
      duration: 0.9,
      delay: 0.9,
      ease: easeOutStrong,
      onUpdate: (latest) => {
        node.textContent = formatBRL(latest)
      },
    })

    return () => controls.stop()
  }, [reduce])

  return (
    <span
      ref={ref}
      className="font-heading text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl"
    >
      {formatBRL(reduce ? REVENUE_BEFORE + PAYMENT : REVENUE_BEFORE)}
    </span>
  )
}
