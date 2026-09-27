"use client"

import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import {
  ArrowUpRightIcon,
  BanknoteIcon,
  CheckIcon,
  PencilIcon,
  Trash2Icon,
  UserIcon,
  XIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"

import { MockAvatar, MockButton, MockEvent, MockSurface } from "./mock"
import { popIn, riseIn } from "./motion"
import { useSequence } from "./use-sequence"

type FlowMockProps = {
  /** Runs the figure; off screen it waits at its first phase. */
  active: boolean
  className?: string
}

const CUSTOMER_TABS = ["Agenda", "Pagamentos", "Histórico", "Documentos"]

const CUSTOMER_ROWS = [
  { day: "qua, 30 set", time: "14:00", title: "Avaliação inicial" },
  { day: "sex, 9 out", time: "14:00", title: "Retorno" },
  { day: "sex, 23 out", time: "14:00", title: "Retorno" },
]

const CUSTOMER_MARKS = [250, 700] as const

/**
 * The customer's sheet filling in: first the person, then the tabs that
 * belong to her, then the agenda that gathered itself under the first one.
 */
export function CustomerMock({ active, className }: FlowMockProps) {
  const reduce = useReducedMotion()
  const phase = useSequence(CUSTOMER_MARKS, active)

  return (
    <MockSurface className={cn("flex flex-col p-4 sm:p-5", className)}>
      <motion.div className="flex items-center gap-3" {...riseIn(reduce, 0.05)}>
        <MockAvatar name="Marina" tone="rose" className="size-9 text-sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">Marina Cotrim</p>
          <p className="truncate text-xs text-muted-foreground">
            (11) 98213-4471
          </p>
        </div>
        <MockButton variant="outline" size="xs">
          <PencilIcon />
          Editar
        </MockButton>
      </motion.div>

      <div className="mt-5 flex gap-1 border-b">
        {CUSTOMER_TABS.map((tab, index) => (
          <motion.span
            key={tab}
            className={cn(
              "relative px-2 pb-2 text-xs",
              index === 0
                ? "font-medium text-foreground"
                : "text-muted-foreground"
            )}
            {...riseIn(reduce, 0.18 + index * 0.05)}
          >
            {tab}
            {index === 0 ? (
              <span className="absolute inset-x-0 -bottom-px h-px bg-foreground" />
            ) : null}
          </motion.span>
        ))}
      </div>

      <ul className="mt-3 flex flex-col gap-1.5">
        <AnimatePresence initial={false}>
          {CUSTOMER_ROWS.slice(0, phase === 0 ? 0 : phase + 1).map(
            (row, index) => (
              <motion.li
                key={row.day}
                className="flex items-center gap-3 rounded-lg bg-muted/50 px-3 py-2"
                {...riseIn(reduce, index * 0.06)}
              >
                <span className="w-20 shrink-0 text-xs text-muted-foreground">
                  {row.day}
                </span>
                <span className="w-10 shrink-0 font-mono text-xs tabular-nums">
                  {row.time}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                  {row.title}
                </span>
                <span
                  data-event-tone="rose"
                  className="size-2 shrink-0 rounded-full bg-(--event-accent)"
                />
              </motion.li>
            )
          )}
        </AnimatePresence>
      </ul>
    </MockSurface>
  )
}

const SCHEDULE_HOURS = [13, 14, 15, 16, 17]
const SCHEDULE_MARKS = [300, 1000, 2000] as const

/**
 * One afternoon column. The block lands, its popover opens beside it the
 * way the real one does, and "Aguardando" marks the client who arrived.
 */
export function ScheduleMock({ active, className }: FlowMockProps) {
  const reduce = useReducedMotion()
  const phase = useSequence(SCHEDULE_MARKS, active)
  const landed = phase >= 1
  const popover = phase >= 2
  const waiting = phase >= 3

  return (
    <MockSurface className={cn("flex", className)}>
      <div className="relative w-10 shrink-0 border-r border-border/40">
        {SCHEDULE_HOURS.map((hour, index) => (
          <span
            key={hour}
            className="absolute right-1.5 -translate-y-1/2 font-mono text-[9px] text-muted-foreground tabular-nums"
            style={{ top: `${(index / SCHEDULE_HOURS.length) * 100}%` }}
          >
            {index === 0 ? null : `${hour}:00`}
          </span>
        ))}
      </div>

      <div className="relative flex-1">
        <div className="absolute inset-0">
          {SCHEDULE_HOURS.map((hour) => (
            <div
              key={hour}
              className="border-t border-border/70"
              style={{ height: `${100 / SCHEDULE_HOURS.length}%` }}
            />
          ))}
        </div>

        <div className="absolute inset-y-0 left-0 w-[46%] sm:w-[38%]">
          <AnimatePresence>
            {landed ? (
              <motion.div
                key="block"
                className="absolute inset-x-[3px]"
                style={{ top: "20%", height: "20%" }}
                {...popIn(reduce)}
              >
                <MockEvent
                  tone="rose"
                  title="Marina Cotrim"
                  time="14:00 - 15:00"
                  waiting={waiting}
                  className="h-full transition-shadow duration-300"
                />
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {popover ? (
            <motion.div
              key="popover"
              className="absolute top-[14%] left-[48%] w-[50%] origin-top-left rounded-xl border bg-popover p-3 text-popover-foreground shadow-md sm:left-[40%] sm:w-[54%]"
              {...popIn(reduce)}
            >
              <p className="font-mono text-[10px] tracking-tight text-muted-foreground tabular-nums">
                14:00 - 15:00
              </p>
              <p className="mt-1 text-sm font-medium">Avaliação inicial</p>
              <p className="mt-1.5 flex items-center gap-1 text-xs text-muted-foreground">
                <UserIcon className="size-3" />
                Marina Cotrim
                <ArrowUpRightIcon className="size-3" />
              </p>
              <div className="mt-3 flex items-center gap-2">
                <span
                  data-event-tone="rose"
                  className="rounded-md bg-(--event-accent)/15 px-1.5 py-1 text-[10px] leading-none font-medium text-(--event-fg)"
                >
                  Em aberto
                </span>
                <AnimatePresence>
                  {waiting ? (
                    <motion.span
                      key="waiting"
                      className="rounded-md bg-calendar-waiting/15 px-1.5 py-1 text-[10px] leading-none font-medium text-calendar-waiting tabular-nums"
                      {...popIn(reduce)}
                    >
                      agora
                    </motion.span>
                  ) : null}
                </AnimatePresence>
              </div>
              <motion.span
                className={cn(
                  "mt-3 inline-flex h-7 items-center rounded-md px-2.5 text-xs font-medium transition-colors duration-200",
                  waiting
                    ? "bg-calendar-waiting/15 text-calendar-waiting"
                    : "bg-muted text-foreground"
                )}
                animate={
                  waiting && !reduce
                    ? { transform: ["scale(1)", "scale(0.96)", "scale(1)"] }
                    : undefined
                }
                transition={{ duration: 0.24 }}
              >
                {waiting ? "Atendido" : "Aguardando"}
              </motion.span>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </MockSurface>
  )
}

const MENU_ITEMS = [
  { icon: CheckIcon, label: "Confirmar" },
  { icon: BanknoteIcon, label: "Adicionar pagamento", highlighted: true },
  { icon: PencilIcon, label: "Editar" },
  { icon: XIcon, label: "Cancelar" },
  { icon: Trash2Icon, label: "Excluir", destructive: true },
]

const PAYMENT_MARKS = [300, 1500, 2100, 2900] as const

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
})

/**
 * The context menu opens on the block, "Adicionar pagamento" is chosen, and
 * the same amount shows up twice more without being typed again: as a line
 * in Finanças and inside the month's revenue.
 */
export function PaymentMock({ active, className }: FlowMockProps) {
  const reduce = useReducedMotion()
  const phase = useSequence(PAYMENT_MARKS, active)
  const menuOpen = phase >= 1 && phase < 2
  const paid = phase >= 2
  const ledger = phase >= 3
  const report = phase >= 4

  return (
    <MockSurface className={cn("flex flex-col gap-4 p-4 sm:p-5", className)}>
      <div className="relative flex h-24 items-start gap-3">
        <div className="relative h-full w-[46%] sm:w-[40%]">
          <MockEvent
            tone="rose"
            title="Marina Cotrim"
            time="14:00 - 15:00"
            className="h-full"
          />
          <AnimatePresence>
            {paid ? (
              <motion.span
                key="paid"
                data-event-tone="rose"
                className="absolute right-2 bottom-2 rounded-md bg-(--event-accent)/15 px-1.5 py-1 text-[10px] leading-none font-medium text-(--event-fg)"
                {...popIn(reduce)}
              >
                Pago
              </motion.span>
            ) : null}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {menuOpen ? (
            <motion.div
              key="menu"
              className="absolute top-3 left-[44%] z-10 w-44 origin-top-left rounded-lg border bg-popover p-1 text-popover-foreground shadow-md sm:left-[38%]"
              {...popIn(reduce)}
            >
              {MENU_ITEMS.map((item) => (
                <span
                  key={item.label}
                  className={cn(
                    "flex items-center gap-2 rounded-sm px-2 py-1.5 text-xs",
                    item.highlighted && "bg-accent text-accent-foreground",
                    item.destructive && "text-destructive"
                  )}
                >
                  <item.icon className="size-3.5 shrink-0 opacity-80" />
                  {item.label}
                </span>
              ))}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-[11px] font-medium tracking-wide text-muted-foreground">
          Finanças
        </p>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-3 rounded-lg bg-muted/50 px-3 py-2 text-xs">
            <span className="size-2 shrink-0 rounded-full bg-destructive/60" />
            <span className="min-w-0 flex-1 truncate text-muted-foreground">
              Aluguel do espaço
            </span>
            <span className="font-mono tabular-nums">
              {currency.format(-1800)}
            </span>
          </div>
          <AnimatePresence>
            {ledger ? (
              <motion.div
                key="ledger"
                className="flex items-center gap-3 rounded-lg bg-muted/50 px-3 py-2 text-xs"
                {...riseIn(reduce)}
              >
                <span
                  data-event-tone="rose"
                  className="size-2 shrink-0 rounded-full bg-(--event-accent)"
                />
                <span className="min-w-0 flex-1 truncate">
                  <span className="font-medium">Avaliação inicial</span>
                  <span className="text-muted-foreground"> · Pix</span>
                </span>
                <span className="font-mono font-medium tabular-nums">
                  {currency.format(180)}
                </span>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border bg-background px-4 py-3">
        <div>
          <p className="text-[11px] font-medium tracking-wide text-muted-foreground">
            Receita · Este mês
          </p>
          <p className="mt-0.5 font-heading text-xl font-semibold tracking-tight tabular-nums">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={report ? "after" : "before"}
                className="inline-block"
                initial={
                  reduce ? false : { opacity: 0, transform: "translateY(6px)" }
                }
                animate={{ opacity: 1, transform: "translateY(0px)" }}
                exit={{ opacity: 0, transform: "translateY(-6px)" }}
                transition={{ duration: 0.22 }}
              >
                {currency.format(report ? 8640 : 8460)}
              </motion.span>
            </AnimatePresence>
          </p>
        </div>
        <span className="text-xs text-muted-foreground">Relatórios</span>
      </div>
    </MockSurface>
  )
}
