"use client"

import { useEffect, type ReactNode } from "react"
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Cash01Icon,
  Clock01Icon,
  Delete02Icon,
  EditIcon,
  PlusSignIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons"

import type { EventTone } from "@/lib/calendar/types"
import { cn } from "@/lib/utils"
import { MockButton, MockEvent } from "@/components/marketing/mock"
import { easeOutStrong, popIn, riseIn } from "@/components/marketing/motion"

import {
  Cursor,
  DesktopWindow,
  MockDialog,
  MockField,
  MockSheet,
  PhoneScreen,
  Stage,
  Touch,
  brl,
  useScene,
  type SceneProps,
} from "./guide-kit"

/* ------------------------------------------------------------------------ */
/* The week both calendar scenes share                                      */
/* ------------------------------------------------------------------------ */

type GridEvent = {
  day: number
  start: number
  end: number
  tone: EventTone
  title: string
}

const WEEK_DAYS = ["seg 28", "ter 29", "qua 30", "qui 1", "sex 2"]
const FIRST_HOUR = 12
const LAST_HOUR = 18
const HOURS = Array.from(
  { length: LAST_HOUR - FIRST_HOUR },
  (_, index) => FIRST_HOUR + index
)

const WEEK_EVENTS: GridEvent[] = [
  { day: 0, start: 12, end: 13, tone: "sage", title: "Rafael Duarte" },
  { day: 0, start: 15.5, end: 16.5, tone: "session", title: "Sessão 2 de 8" },
  { day: 1, start: 13, end: 14.5, tone: "session", title: "Beatriz Nogueira" },
  { day: 1, start: 16, end: 17, tone: "meeting", title: "Reunião de equipe" },
  { day: 2, start: 16.5, end: 17.5, tone: "internal", title: "Caio Ramos" },
  { day: 3, start: 12.5, end: 13.5, tone: "internal", title: "Tiago Lemos" },
  { day: 3, start: 15, end: 17, tone: "hold", title: "Bloqueio" },
  { day: 4, start: 14, end: 15, tone: "sage", title: "Lia Campos" },
]

/** Marina's hour: Wednesday, two to three. */
const MARINA = { day: 2, start: 14, end: 15 }

function hourTop(hour: number) {
  return `${((hour - FIRST_HOUR) / (LAST_HOUR - FIRST_HOUR)) * 100}%`
}

function hourHeight(start: number, end: number) {
  return `${((end - start) / (LAST_HOUR - FIRST_HOUR)) * 100}%`
}

function formatHour(hour: number) {
  const minutes = Math.round((hour % 1) * 60)

  return `${String(Math.floor(hour)).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}

type MarinaState = "none" | "ghost" | "placed"

const MARINA_BLOCK_STYLE = {
  top: hourTop(MARINA.start),
  height: `calc(${hourHeight(MARINA.start, MARINA.end)} - 2px)`,
}

/** The paid glyph the calendar paints on a block once money is attached. */
function PaidGlyph({ show }: { show: boolean }) {
  const reduce = useReducedMotion()

  return (
    <AnimatePresence>
      {show ? (
        <motion.span
          key="paid"
          className="absolute right-1 bottom-1 z-10 flex size-3.5 items-center justify-center rounded-full bg-(--event-accent) text-background"
          {...popIn(reduce)}
        >
          <HugeiconsIcon
            icon={Cash01Icon}
            strokeWidth={2.5}
            className="size-2"
          />
        </motion.span>
      ) : null}
    </AnimatePresence>
  )
}

function MarinaBlock({
  state,
  paid = false,
  className,
  children,
}: {
  state: MarinaState
  paid?: boolean
  className?: string
  children?: ReactNode
}) {
  const reduce = useReducedMotion()

  return (
    <>
      <AnimatePresence>
        {state === "ghost" ? (
          <motion.span
            key="ghost"
            className={cn(
              "absolute rounded-md border border-dashed border-foreground/30 bg-foreground/5",
              className
            )}
            style={MARINA_BLOCK_STYLE}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
          />
        ) : null}
      </AnimatePresence>
      {state === "placed" ? (
        <span
          data-event-tone="rose"
          data-target="marina"
          className={cn(
            "absolute animate-mark-place motion-reduce:animate-quiet-fade",
            className
          )}
          style={MARINA_BLOCK_STYLE}
        >
          <MockEvent
            tone="rose"
            title="Marina Cotrim"
            time="14:00 – 15:00"
            className="h-full"
          />
          <PaidGlyph show={paid} />
          {children}
        </span>
      ) : null}
    </>
  )
}

function WeekGrid({
  marina,
  paid,
  menu,
}: {
  marina: MarinaState
  paid?: boolean
  menu?: ReactNode
}) {
  return (
    <div className="absolute inset-0 flex flex-col p-2 pt-1.5">
      <div className="ml-7 flex shrink-0 gap-1 pb-1">
        {WEEK_DAYS.map((day, index) => (
          <span
            key={day}
            className={cn(
              "flex-1 text-center text-[9px] text-muted-foreground tabular-nums",
              index === MARINA.day && "font-semibold text-foreground"
            )}
          >
            {day}
          </span>
        ))}
      </div>
      <div className="relative flex min-h-0 flex-1">
        <div className="relative w-7 shrink-0">
          {HOURS.map((hour) => (
            <span
              key={hour}
              className="absolute -translate-y-1/2 text-[8.5px] text-muted-foreground tabular-nums"
              style={{ top: hourTop(hour) }}
            >
              {hour}h
            </span>
          ))}
        </div>
        <div className="relative flex flex-1 gap-1">
          {HOURS.map((hour) => (
            <span
              key={hour}
              className="pointer-events-none absolute inset-x-0 border-t border-border/70"
              style={{ top: hourTop(hour) }}
            />
          ))}
          {WEEK_DAYS.map((day, column) => (
            <div key={day} className="relative flex-1">
              {WEEK_EVENTS.filter((event) => event.day === column).map(
                (event) => (
                  <MockEvent
                    key={event.title}
                    tone={event.tone}
                    title={event.title}
                    time={`${formatHour(event.start)} – ${formatHour(event.end)}`}
                    className="absolute inset-x-0"
                    style={{
                      top: hourTop(event.start),
                      height: `calc(${hourHeight(event.start, event.end)} - 2px)`,
                    }}
                  />
                )
              )}
              {column === MARINA.day ? (
                <>
                  <span
                    data-target="slot"
                    className="absolute inset-x-0"
                    style={{
                      top: hourTop(MARINA.start),
                      height: hourHeight(MARINA.start, MARINA.end),
                    }}
                  />
                  <MarinaBlock
                    state={marina}
                    paid={paid}
                    className="inset-x-0 z-20"
                  >
                    {menu}
                  </MarinaBlock>
                </>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/**
 * The day on a phone: one column, hours down the side, the same Wednesday as
 * the week on a computer.
 */
const DAY_EVENTS = WEEK_EVENTS.filter(
  (event) => event.day === MARINA.day
).concat([
  { day: 2, start: 12, end: 13, tone: "sage", title: "Rafael Duarte" },
  {
    day: 2,
    start: 15.25,
    end: 16.25,
    tone: "session",
    title: "Beatriz Nogueira",
  },
])

function DayColumn({ marina, paid }: { marina: MarinaState; paid?: boolean }) {
  return (
    <div className="absolute inset-0 flex flex-col px-3 pt-1 pb-14">
      <span className="pb-2 text-xs font-semibold tracking-tight">
        Quarta, 30 de setembro
      </span>
      <div className="relative flex min-h-0 flex-1">
        <div className="relative w-8 shrink-0">
          {HOURS.map((hour) => (
            <span
              key={hour}
              className="absolute -translate-y-1/2 text-[9px] text-muted-foreground tabular-nums"
              style={{ top: hourTop(hour) }}
            >
              {hour}h
            </span>
          ))}
        </div>
        <div className="relative flex-1">
          {HOURS.map((hour) => (
            <span
              key={hour}
              className="absolute inset-x-0 border-t border-border/70"
              style={{ top: hourTop(hour) }}
            />
          ))}
          {DAY_EVENTS.map((event) => (
            <MockEvent
              key={event.title}
              tone={event.tone}
              title={event.title}
              time={`${formatHour(event.start)} – ${formatHour(event.end)}`}
              className="absolute inset-x-0"
              style={{
                top: hourTop(event.start),
                height: `calc(${hourHeight(event.start, event.end)} - 2px)`,
              }}
            />
          ))}
          <span
            data-target="slot"
            className="absolute inset-x-0"
            style={{
              top: hourTop(MARINA.start),
              height: hourHeight(MARINA.start, MARINA.end),
            }}
          />
          <MarinaBlock state={marina} paid={paid} className="inset-x-0 z-10" />
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Calendário                                                               */
/* ------------------------------------------------------------------------ */

const TONES: EventTone[] = [
  "session",
  "meeting",
  "internal",
  "sage",
  "rose",
  "hold",
]

function EventForm() {
  return (
    <>
      <MockField label="Cliente">
        <span className="size-2 rounded-full bg-[oklch(0.5_0.07_20)]" />
        Marina Cotrim
      </MockField>
      <MockField label="Horário">
        <HugeiconsIcon
          icon={Clock01Icon}
          strokeWidth={2}
          className="size-2.5 text-muted-foreground"
        />
        <span className="tabular-nums">qua, 30/09 14:00 – 15:00</span>
      </MockField>
      <span className="flex flex-col gap-1">
        <span className="text-[9px] font-medium text-muted-foreground">
          Cor
        </span>
        <span className="flex gap-1.5">
          {TONES.map((tone) => (
            <span
              key={tone}
              data-event-tone={tone}
              className={cn(
                "size-3.5 rounded-full bg-(--event-accent)",
                tone === "rose" &&
                  "ring-2 ring-(--event-accent)/40 ring-offset-1 ring-offset-popover"
              )}
            />
          ))}
        </span>
      </span>
    </>
  )
}

const DESKTOP_CALENDAR_MARKS = [500, 1200, 1350, 2500, 3000, 3150] as const

function DesktopCalendar() {
  const phase = useScene(DESKTOP_CALENDAR_MARKS)
  const dialog = phase >= 3 && phase < 6
  const marina: MarinaState =
    phase >= 6 ? "placed" : phase >= 2 ? "ghost" : "none"

  return (
    <Stage className="aspect-16/9">
      <DesktopWindow
        active="Calendário"
        title="Calendário"
        overlay={
          <AnimatePresence>
            {dialog ? (
              <MockDialog key="dialog">
                <span className="text-xs font-semibold tracking-tight">
                  Novo evento
                </span>
                <EventForm />
                <span className="flex justify-end gap-1.5 pt-0.5">
                  <MockButton variant="ghost" size="xs">
                    Cancelar
                  </MockButton>
                  <span data-target="create">
                    <MockButton size="xs">Criar evento</MockButton>
                  </span>
                </span>
              </MockDialog>
            ) : null}
          </AnimatePresence>
        }
      >
        <WeekGrid marina={marina} />
      </DesktopWindow>
      <Cursor
        target={phase >= 4 && phase < 6 ? "create" : phase >= 1 ? "slot" : null}
        pressed={phase === 2 || phase === 5}
      />
    </Stage>
  )
}

const MOBILE_CALENDAR_MARKS = [600, 800, 2400, 2600] as const

function MobileCalendar() {
  const phase = useScene(MOBILE_CALENDAR_MARKS)
  const sheet = phase >= 2 && phase < 4
  const marina: MarinaState =
    phase >= 4 ? "placed" : phase >= 1 ? "ghost" : "none"

  return (
    <Stage className="h-full">
      <PhoneScreen
        overlay={
          <AnimatePresence>
            {sheet ? (
              <MockSheet key="sheet" className="gap-2">
                <span className="text-xs font-semibold tracking-tight">
                  Novo evento
                </span>
                <EventForm />
                <span
                  data-target="create"
                  className="mt-1 flex h-8 items-center justify-center rounded-md bg-primary text-[10px] font-medium text-primary-foreground"
                >
                  Criar evento
                </span>
              </MockSheet>
            ) : null}
          </AnimatePresence>
        }
      >
        <DayColumn marina={marina} />
      </PhoneScreen>
      {phase === 1 ? <Touch key="slot" target="slot" /> : null}
      {phase === 3 ? <Touch key="create" target="create" /> : null}
    </Stage>
  )
}

export function CalendarScene({ device }: SceneProps) {
  return device === "desktop" ? <DesktopCalendar /> : <MobileCalendar />
}

/* ------------------------------------------------------------------------ */
/* Pagamento                                                                */
/* ------------------------------------------------------------------------ */

function PaymentForm() {
  return (
    <>
      <MockField label="Valor">
        <span className="font-medium tabular-nums">{brl(180)}</span>
      </MockField>
      <span className="grid grid-cols-2 gap-1.5">
        <MockField label="Forma">Pix</MockField>
        <MockField label="Data">
          <span className="tabular-nums">30/09/2026</span>
        </MockField>
      </span>
    </>
  )
}

const CONTEXT_ITEMS = [
  { label: "Adicionar pagamento", icon: Cash01Icon, target: "add-payment" },
  { label: "Editar", icon: EditIcon },
  { label: "Excluir", icon: Delete02Icon, destructive: true },
]

/** A "+ R$ 180" that floats up off the block once the money lands. */
function MoneyFloat({ show }: { show: boolean }) {
  const reduce = useReducedMotion()

  if (!show || reduce) return null

  return (
    <motion.span
      className="pointer-events-none absolute -top-1 left-1/2 z-30 rounded-full bg-foreground px-1.5 py-0.5 text-[9px] font-semibold whitespace-nowrap text-background tabular-nums"
      initial={{ opacity: 0, transform: "translate(-50%, 0px)" }}
      animate={{
        opacity: [0, 1, 1, 0],
        transform: [
          "translate(-50%, 0px)",
          "translate(-50%, -14px)",
          "translate(-50%, -20px)",
          "translate(-50%, -28px)",
        ],
      }}
      transition={{
        duration: 1.4,
        times: [0, 0.2, 0.75, 1],
        ease: easeOutStrong,
      }}
    >
      + {brl(180)}
    </motion.span>
  )
}

const DESKTOP_PAYMENT_MARKS = [
  500, 1100, 1250, 1900, 2350, 2500, 3200, 3350,
] as const

function DesktopPayment() {
  const reduce = useReducedMotion()
  const phase = useScene(DESKTOP_PAYMENT_MARKS)
  const menu = phase >= 3 && phase < 6
  const dialog = phase >= 6 && phase < 8
  const paid = phase >= 8

  return (
    <Stage className="aspect-16/9">
      <DesktopWindow
        active="Calendário"
        title="Calendário"
        overlay={
          <AnimatePresence>
            {dialog ? (
              <MockDialog key="payment">
                <span className="flex flex-col gap-0.5">
                  <span className="text-xs font-semibold tracking-tight">
                    Adicionar pagamento
                  </span>
                  <span className="text-[9px] text-muted-foreground">
                    Marina Cotrim, qua 30/09 às 14:00
                  </span>
                </span>
                <PaymentForm />
                <span className="flex justify-end pt-0.5">
                  <span data-target="save">
                    <MockButton size="xs">Salvar</MockButton>
                  </span>
                </span>
              </MockDialog>
            ) : null}
          </AnimatePresence>
        }
      >
        <WeekGrid
          marina="placed"
          paid={paid}
          menu={
            <>
              <AnimatePresence>
                {menu ? (
                  <motion.span
                    key="menu"
                    className="absolute top-3 left-[calc(100%+4px)] z-30 flex w-max flex-col gap-px rounded-lg bg-popover p-1 text-[9.5px] text-popover-foreground shadow-lg ring-1 ring-foreground/10"
                    style={{ transformOrigin: "top left" }}
                    {...popIn(reduce)}
                  >
                    {CONTEXT_ITEMS.map((item, index) => (
                      <span key={item.label} className="contents">
                        {index === 1 || index === 2 ? (
                          <span className="-mx-1 my-0.5 h-px bg-border" />
                        ) : null}
                        <span
                          data-target={item.target}
                          className={cn(
                            "flex items-center gap-1.5 rounded-md px-1.5 py-1 whitespace-nowrap",
                            item.target && phase >= 4 && "bg-accent",
                            item.destructive && "text-destructive"
                          )}
                        >
                          <HugeiconsIcon
                            icon={item.icon}
                            strokeWidth={2}
                            className="size-3 shrink-0"
                          />
                          {item.label}
                        </span>
                      </span>
                    ))}
                  </motion.span>
                ) : null}
              </AnimatePresence>
              <MoneyFloat show={paid} />
            </>
          }
        />
      </DesktopWindow>
      <Cursor
        target={
          phase >= 6 && phase < 8
            ? "save"
            : phase >= 4 && phase < 6
              ? "add-payment"
              : phase >= 1
                ? "marina"
                : null
        }
        pressed={phase === 2 || phase === 5 || phase === 7}
      />
    </Stage>
  )
}

const DETAIL_ACTIONS = [
  { label: "Confirmação", icon: Tick02Icon },
  { label: "Aguardando", icon: Clock01Icon },
  { label: "Pagamento", icon: Cash01Icon, target: "pay" },
]

const MOBILE_PAYMENT_MARKS = [600, 800, 2000, 2200, 3300, 3500] as const

function MobilePayment() {
  const reduce = useReducedMotion()
  const phase = useScene(MOBILE_PAYMENT_MARKS)
  const details = phase >= 2 && phase < 4
  const payment = phase >= 4 && phase < 6
  const paid = phase >= 6

  return (
    <Stage className="h-full">
      <PhoneScreen
        overlay={
          <AnimatePresence mode="wait">
            {details ? (
              <MockSheet key="details" className="gap-2.5">
                <span className="flex flex-col gap-0.5">
                  <span className="text-xs font-semibold tracking-tight">
                    Marina Cotrim
                  </span>
                  <span className="text-[9.5px] text-muted-foreground tabular-nums">
                    Quarta, 30/09, 14:00 – 15:00
                  </span>
                </span>
                <span className="grid grid-cols-3 gap-1.5">
                  {DETAIL_ACTIONS.map((action) => (
                    <span
                      key={action.label}
                      data-target={action.target}
                      className="flex flex-col items-center gap-1 rounded-lg bg-muted/70 py-2 text-[9px] font-medium"
                    >
                      <HugeiconsIcon
                        icon={action.icon}
                        strokeWidth={2}
                        className="size-3.5"
                      />
                      {action.label}
                    </span>
                  ))}
                </span>
              </MockSheet>
            ) : null}
            {payment ? (
              <MockSheet key="payment" className="gap-2">
                <span className="text-xs font-semibold tracking-tight">
                  Adicionar pagamento
                </span>
                <PaymentForm />
                <span
                  data-target="save"
                  className="mt-1 flex h-8 items-center justify-center rounded-md bg-primary text-[10px] font-medium text-primary-foreground"
                >
                  Salvar
                </span>
              </MockSheet>
            ) : null}
          </AnimatePresence>
        }
      >
        <DayColumn marina="placed" paid={paid} />
        <AnimatePresence>
          {paid ? (
            <motion.span
              key="toast"
              className="absolute top-1 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full border bg-popover px-2.5 py-1 text-[9.5px] font-medium whitespace-nowrap shadow-md"
              {...riseIn(reduce, 0.15)}
            >
              <HugeiconsIcon
                icon={Tick02Icon}
                strokeWidth={2.5}
                className="size-3"
              />
              Pagamento adicionado
            </motion.span>
          ) : null}
        </AnimatePresence>
      </PhoneScreen>
      {phase === 1 ? <Touch key="event" target="marina" /> : null}
      {phase === 3 ? <Touch key="pay" target="pay" /> : null}
      {phase === 5 ? <Touch key="save" target="save" /> : null}
    </Stage>
  )
}

export function PaymentScene({ device }: SceneProps) {
  return device === "desktop" ? <DesktopPayment /> : <MobilePayment />
}

/* ------------------------------------------------------------------------ */
/* Finanças                                                                 */
/* ------------------------------------------------------------------------ */

type Entry = {
  date: string
  title: string
  category: string
  value: number
}

const ENTRIES: Entry[] = [
  { date: "30/09", title: "Marina Cotrim", category: "Sessões", value: 180 },
  {
    date: "29/09",
    title: "Material de escritório",
    category: "Insumos",
    value: -86,
  },
  { date: "29/09", title: "Beatriz Nogueira", category: "Sessões", value: 220 },
  { date: "28/09", title: "Rafael Duarte", category: "Avaliações", value: 150 },
]

const RENT: Entry = {
  date: "30/09",
  title: "Aluguel da sala",
  category: "Aluguel",
  value: -1200,
}

const FILTERS = ["Todas", "Receitas", "Despesas"]

function EntryRow({ entry, compact }: { entry: Entry; compact: boolean }) {
  return (
    <span className="flex items-center gap-2 border-b px-2 py-1.5 text-[10px] last:border-b-0">
      <span
        className={cn(
          "size-1.5 shrink-0 rounded-full",
          entry.value < 0 ? "bg-destructive/70" : "bg-brand"
        )}
      />
      {compact ? null : (
        <span className="w-8 shrink-0 text-[9px] text-muted-foreground tabular-nums">
          {entry.date}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{entry.title}</span>
        {compact ? (
          <span className="block truncate text-[8.5px] text-muted-foreground">
            {entry.category}
          </span>
        ) : null}
      </span>
      {compact ? null : (
        <span className="w-16 truncate text-[9px] text-muted-foreground">
          {entry.category}
        </span>
      )}
      <span
        className={cn(
          "shrink-0 font-medium tabular-nums",
          entry.value < 0 && "text-muted-foreground"
        )}
      >
        {brl(entry.value, { signed: true })}
      </span>
    </span>
  )
}

function Ledger({
  filter,
  rent,
  compact,
}: {
  filter: number
  rent: boolean
  compact: boolean
}) {
  const reduce = useReducedMotion()
  const entries = (rent ? [RENT, ...ENTRIES] : ENTRIES).filter((entry) =>
    filter === 2 ? entry.value < 0 : filter === 1 ? entry.value > 0 : true
  )

  return (
    <div className="flex flex-col gap-2">
      <span className="flex items-center gap-2">
        <span className="flex h-6 items-center rounded-md border bg-card p-0.5 text-[9.5px]">
          {FILTERS.map((label, index) => (
            <span
              key={label}
              data-target={`filter-${index}`}
              className={cn(
                "flex h-full items-center rounded-[5px] px-2 transition-colors duration-200",
                index === filter
                  ? "bg-muted font-medium text-foreground"
                  : "text-muted-foreground"
              )}
            >
              {label}
            </span>
          ))}
        </span>
        <span data-target="new" className="ml-auto">
          <MockButton size="xs">
            <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} />
            {compact ? "Nova" : "Nova transação"}
          </MockButton>
        </span>
      </span>
      <div className="flex flex-col overflow-hidden rounded-lg border bg-card">
        <AnimatePresence initial={false} mode="popLayout">
          {entries.map((entry) => (
            <motion.span
              key={entry.title}
              className="block"
              layout={!reduce}
              {...riseIn(reduce)}
              transition={{ duration: 0.3, ease: easeOutStrong }}
            >
              <EntryRow entry={entry} compact={compact} />
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
    </div>
  )
}

function TransactionForm({ expense }: { expense: boolean }) {
  return (
    <>
      <span className="grid grid-cols-2 rounded-md bg-muted p-0.5 text-[9.5px]">
        {["Receita", "Despesa"].map((label, index) => {
          const active = expense ? index === 1 : index === 0

          return (
            <span
              key={label}
              data-target={index === 1 ? "expense" : undefined}
              className={cn(
                "flex h-5 items-center justify-center rounded-[5px] transition-[background-color,color,box-shadow] duration-200",
                active
                  ? "bg-background font-medium text-foreground shadow-xs"
                  : "text-muted-foreground"
              )}
            >
              {label}
            </span>
          )
        })}
      </span>
      <MockField label="Descrição">{expense ? RENT.title : ""}</MockField>
      <span className="grid grid-cols-2 gap-1.5">
        <MockField label="Categoria">{expense ? RENT.category : ""}</MockField>
        <MockField label="Valor">
          <span className="tabular-nums">{expense ? brl(1200) : ""}</span>
        </MockField>
      </span>
    </>
  )
}

const DESKTOP_FINANCE_MARKS = [
  500, 1100, 1250, 1800, 2200, 2350, 2900, 3050, 3700, 4250, 4400,
] as const

function DesktopFinances() {
  const phase = useScene(DESKTOP_FINANCE_MARKS)
  const dialog = phase >= 3 && phase < 8
  const expense = phase >= 5
  const rent = phase >= 8
  const filter = phase >= 11 ? 2 : 0

  const target =
    phase >= 9
      ? "filter-2"
      : phase >= 6
        ? "save"
        : phase >= 4
          ? "expense"
          : phase >= 1
            ? "new"
            : null

  return (
    <Stage className="aspect-16/9">
      <DesktopWindow
        active="Finanças"
        title="Finanças"
        overlay={
          <AnimatePresence>
            {dialog ? (
              <MockDialog key="transaction">
                <span className="text-xs font-semibold tracking-tight">
                  Nova transação
                </span>
                <TransactionForm expense={expense} />
                <span className="flex justify-end pt-0.5">
                  <span data-target="save">
                    <MockButton size="xs">Salvar</MockButton>
                  </span>
                </span>
              </MockDialog>
            ) : null}
          </AnimatePresence>
        }
      >
        <div className="p-3">
          <Ledger filter={filter} rent={rent} compact={false} />
        </div>
      </DesktopWindow>
      <Cursor
        target={phase >= 8 && phase < 9 ? null : target}
        pressed={phase === 2 || phase === 5 || phase === 7 || phase === 10}
      />
    </Stage>
  )
}

const MOBILE_FINANCE_MARKS = [
  600, 800, 1600, 1800, 2700, 2900, 3700, 3900,
] as const

function MobileFinances() {
  const phase = useScene(MOBILE_FINANCE_MARKS)
  const sheet = phase >= 2 && phase < 6
  const expense = phase >= 4
  const rent = phase >= 6
  const filter = phase >= 8 ? 2 : 0

  return (
    <Stage className="h-full">
      <PhoneScreen
        overlay={
          <AnimatePresence>
            {sheet ? (
              <MockSheet key="sheet" className="gap-2">
                <span className="text-xs font-semibold tracking-tight">
                  Nova transação
                </span>
                <TransactionForm expense={expense} />
                <span
                  data-target="save"
                  className="mt-1 flex h-8 items-center justify-center rounded-md bg-primary text-[10px] font-medium text-primary-foreground"
                >
                  Salvar
                </span>
              </MockSheet>
            ) : null}
          </AnimatePresence>
        }
      >
        <div className="p-3">
          <Ledger filter={filter} rent={rent} compact />
        </div>
      </PhoneScreen>
      {phase === 1 ? <Touch key="new" target="new" /> : null}
      {phase === 3 ? <Touch key="expense" target="expense" /> : null}
      {phase === 5 ? <Touch key="save" target="save" /> : null}
      {phase === 7 ? <Touch key="filter" target="filter-2" /> : null}
    </Stage>
  )
}

export function FinancesScene({ device }: SceneProps) {
  return device === "desktop" ? <DesktopFinances /> : <MobileFinances />
}

/* ------------------------------------------------------------------------ */
/* Relatórios                                                               */
/* ------------------------------------------------------------------------ */

function CountUp({ value }: { value: number }) {
  const reduce = useReducedMotion()
  const amount = useMotionValue(reduce ? value : 0)
  const text = useTransform(amount, (current) => brl(Math.round(current)))

  useEffect(() => {
    if (reduce) {
      amount.set(value)
      return
    }

    const controls = animate(amount, value, {
      duration: 1.1,
      ease: easeOutStrong,
      delay: 0.15,
    })

    return () => controls.stop()
  }, [amount, reduce, value])

  return <motion.span className="tabular-nums">{text}</motion.span>
}

const INCOME = [1480, 2120, 1760, 2280, 1940, 2460]
const EXPENSES = [620, 380, 940, 410, 560, 300]
const PEAK = Math.max(...INCOME, ...EXPENSES)

const CATEGORIES = [
  { label: "Sessões", share: 58, tone: "session" },
  { label: "Avaliações", share: 24, tone: "rose" },
  { label: "Pacotes", share: 18, tone: "sage" },
] as const

function ReportsBody({ compact }: { compact: boolean }) {
  const reduce = useReducedMotion()
  const income = INCOME.reduce((sum, value) => sum + value, 0)
  const expenses = EXPENSES.reduce((sum, value) => sum + value, 0)

  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <span className="grid grid-cols-3 gap-1.5">
        {[
          { label: "Receita", value: income },
          { label: "Despesas", value: expenses },
          { label: "Resultado", value: income - expenses },
        ].map((item, index) => (
          <span
            key={item.label}
            className={cn(
              "flex min-w-0 flex-col gap-0.5 rounded-lg border bg-card px-2 py-1.5 shadow-xs",
              index === 2 && "bg-foreground text-background"
            )}
          >
            <span
              className={cn(
                "truncate text-[8.5px]",
                index === 2 ? "text-background/70" : "text-muted-foreground"
              )}
            >
              {item.label}
            </span>
            <span
              className={cn(
                "truncate font-semibold tracking-tight",
                compact ? "text-[10px]" : "text-xs"
              )}
            >
              <CountUp value={item.value} />
            </span>
          </span>
        ))}
      </span>

      <div className="flex min-h-0 flex-1 flex-col rounded-lg border bg-card p-2 shadow-xs">
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex flex-1 items-end gap-2.5 px-1">
            {INCOME.map((value, index) => (
              <motion.span
                key={index}
                className="flex-1 rounded-t-[3px] bg-brand/75"
                style={{
                  height: `${(value / PEAK) * 100}%`,
                  transformOrigin: "bottom",
                }}
                initial={
                  reduce ? false : { transform: "scaleY(0.05)", opacity: 0 }
                }
                animate={{ transform: "scaleY(1)", opacity: 1 }}
                transition={{
                  duration: 0.5,
                  ease: easeOutStrong,
                  delay: 0.2 + index * 0.06,
                }}
              />
            ))}
          </div>
          <span className="h-px shrink-0 bg-border" />
          <div className="flex h-[38%] items-start gap-2.5 px-1">
            {EXPENSES.map((value, index) => (
              <motion.span
                key={index}
                className="flex-1 rounded-b-[3px] bg-foreground/25"
                style={{
                  height: `${(value / PEAK) * 100 * 1.6}%`,
                  transformOrigin: "top",
                }}
                initial={
                  reduce ? false : { transform: "scaleY(0.05)", opacity: 0 }
                }
                animate={{ transform: "scaleY(1)", opacity: 1 }}
                transition={{
                  duration: 0.5,
                  ease: easeOutStrong,
                  delay: 0.45 + index * 0.06,
                }}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <span className="flex h-2 gap-0.5 overflow-hidden rounded-full">
          {CATEGORIES.map((category, index) => (
            <motion.span
              key={category.label}
              data-event-tone={category.tone}
              className="h-full bg-(--event-accent)"
              style={{ width: `${category.share}%`, transformOrigin: "left" }}
              initial={reduce ? false : { transform: "scaleX(0)", opacity: 0 }}
              animate={{ transform: "scaleX(1)", opacity: 1 }}
              transition={{
                duration: 0.45,
                ease: easeOutStrong,
                delay: 0.8 + index * 0.1,
              }}
            />
          ))}
        </span>
        <span className="flex gap-2.5 text-[8.5px] text-muted-foreground">
          {CATEGORIES.map((category) => (
            <span key={category.label} className="flex items-center gap-1">
              <span
                data-event-tone={category.tone}
                className="size-1.5 rounded-full bg-(--event-accent)"
              />
              {category.label}
              <span className="tabular-nums">{category.share}%</span>
            </span>
          ))}
        </span>
      </div>
    </div>
  )
}

export function ReportsScene({ device }: SceneProps) {
  return device === "desktop" ? (
    <Stage className="aspect-16/9">
      <DesktopWindow active="Relatórios" title="Relatórios">
        <ReportsBody compact={false} />
      </DesktopWindow>
    </Stage>
  ) : (
    <Stage className="h-full">
      <PhoneScreen>
        <div className="absolute inset-0 pb-12">
          <ReportsBody compact />
        </div>
      </PhoneScreen>
    </Stage>
  )
}
