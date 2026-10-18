"use client"

import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Calendar03Icon,
  ChartIcon,
  File02Icon,
  SearchIcon,
  Tick02Icon,
  UserGroupIcon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons"

import type { EventTone } from "@/lib/calendar/types"
import { cn } from "@/lib/utils"
import { platformNav } from "@/components/layout/nav-items"
import {
  MockAvatar,
  MockButton,
  MockEvent,
  MockKbd,
} from "@/components/marketing/mock"
import { easeOutStrong, popIn, riseIn } from "@/components/marketing/motion"
import { AssemblingMark } from "@/components/protected/onboarding/assembling-mark"
import { useIsMac } from "@/hooks/use-is-mac"

import {
  Cursor,
  DesktopWindow,
  MockSheet,
  MockSwitch,
  ORGANIZATION,
  PhoneScreen,
  Stage,
  Touch,
  brl,
  useScene,
  type SceneProps,
} from "./guide-kit"

/** A quiet line of text that is not the point of the scene. */
function Sketch({ className }: { className?: string }) {
  return (
    <span
      className={cn("block h-1.5 rounded-full bg-foreground/10", className)}
    />
  )
}

/* ------------------------------------------------------------------------ */
/* Boas-vindas                                                              */
/* ------------------------------------------------------------------------ */

type LandingBlock = {
  column: number
  top: number
  height: number
  tone: EventTone
  title: string
}

/** A week that fills itself, the same way a real one does. */
const WELCOME_BLOCKS: LandingBlock[] = [
  { column: 0, top: 8, height: 20, tone: "sage", title: "Rafael" },
  { column: 0, top: 58, height: 24, tone: "session", title: "Sessão 2/8" },
  { column: 1, top: 22, height: 30, tone: "session", title: "Beatriz" },
  { column: 1, top: 70, height: 16, tone: "meeting", title: "Equipe" },
  { column: 2, top: 4, height: 18, tone: "rose", title: "Marina" },
  { column: 2, top: 46, height: 26, tone: "internal", title: "Tiago" },
  { column: 3, top: 30, height: 22, tone: "sage", title: "Lia" },
  { column: 3, top: 64, height: 22, tone: "hold", title: "Bloqueio" },
  { column: 4, top: 12, height: 34, tone: "meeting", title: "Avaliação" },
  { column: 4, top: 60, height: 18, tone: "rose", title: "Caio" },
]

export function WelcomeScene({ device }: SceneProps) {
  const columns = device === "desktop" ? 5 : 3

  return (
    <Stage className={device === "desktop" ? "aspect-16/9" : "h-full"}>
      <div className="absolute inset-4 flex gap-1.5">
        {Array.from({ length: columns }).map((_, column) => (
          <div
            key={column}
            className="relative flex-1 rounded-md bg-card/60 ring-1 ring-border/60"
          >
            {WELCOME_BLOCKS.filter((block) => block.column === column).map(
              (block, index) => (
                <MockEvent
                  key={block.title}
                  tone={block.tone}
                  title={block.title}
                  compact={block.height < 20}
                  className="absolute inset-x-1 animate-mark-place motion-reduce:animate-quiet-fade"
                  style={{
                    top: `${block.top}%`,
                    height: `${block.height}%`,
                    animationDelay: `${120 + (column * 2 + index) * 70}ms`,
                  }}
                />
              )
            )}
          </div>
        ))}
      </div>
      {/* The mark lands last, over a soft clearing in the week. */}
      <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(closest-side,var(--color-background)_45%,transparent)]">
        <div className="flex flex-col items-center gap-3">
          <span className="flex size-16 items-center justify-center rounded-2xl bg-card shadow-[0_1px_2px_-1px_oklch(0_0_0/0.1),0_16px_40px_-20px_oklch(0_0_0/0.3)] ring-1 ring-border">
            <AssemblingMark className="size-8" />
          </span>
          <span className="animate-rise font-heading text-sm font-semibold tracking-tight [animation-delay:600ms]">
            Moment
          </span>
        </div>
      </div>
    </Stage>
  )
}

/* ------------------------------------------------------------------------ */
/* Menu e busca                                                             */
/* ------------------------------------------------------------------------ */

const QUERY = "mari"

const RESULTS = [
  {
    kind: "Clientes",
    title: "Marina Cotrim",
    meta: "(11) 98765-4321",
    tone: "rose",
  },
  {
    kind: "Clientes",
    title: "Mariana Prado",
    meta: "(11) 91234-5678",
    tone: "sage",
  },
  {
    kind: "Eventos",
    title: "Marina Cotrim",
    meta: "qua, 30/09 às 14:00",
    tone: "rose",
  },
] as const

function SearchResults({ typed }: { typed: number }) {
  const reduce = useReducedMotion()
  const query = QUERY.slice(0, typed)

  return (
    <>
      <span className="flex h-7 items-center gap-1.5 border-b px-2.5 text-[10px]">
        <HugeiconsIcon
          icon={SearchIcon}
          strokeWidth={2}
          className="size-3 shrink-0 text-muted-foreground"
        />
        <span>{query}</span>
        <span className="-ml-1 h-3 w-px animate-pulse bg-foreground" />
        {query ? null : (
          <span className="-ml-1 text-muted-foreground">
            Buscar clientes, eventos e lançamentos
          </span>
        )}
      </span>
      <div className="flex min-h-24 flex-col gap-0.5 p-1">
        <AnimatePresence initial={false}>
          {typed >= 2
            ? RESULTS.map((result, index) => (
                <motion.span
                  key={`${result.kind}-${result.title}`}
                  data-target={index === 0 ? "result" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-1.5 py-1",
                    index === 0 && typed >= QUERY.length && "bg-accent"
                  )}
                  {...riseIn(reduce, index * 0.04)}
                >
                  {result.kind === "Clientes" ? (
                    <MockAvatar
                      name={result.title}
                      tone={result.tone}
                      className="size-5 text-[9px]"
                    />
                  ) : (
                    <span
                      data-event-tone={result.tone}
                      className="flex size-5 shrink-0 items-center justify-center rounded-full bg-(--event-bg)"
                    >
                      <HugeiconsIcon
                        icon={Calendar03Icon}
                        strokeWidth={2}
                        className="size-2.5 text-(--event-fg)"
                      />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[10px] font-medium">
                      {result.title}
                    </span>
                    <span className="block truncate text-[9px] text-muted-foreground">
                      {result.meta}
                    </span>
                  </span>
                  <span className="text-[8.5px] text-muted-foreground">
                    {result.kind === "Clientes" ? "Cliente" : "Evento"}
                  </span>
                </motion.span>
              ))
            : null}
        </AnimatePresence>
      </div>
    </>
  )
}

/** A quiet dashboard behind the palette, so the window is not empty. */
function QuietPage() {
  return (
    <div className="flex flex-col gap-2 p-3">
      <div className="flex flex-col gap-2 rounded-lg border bg-card p-2.5">
        <Sketch className="w-10" />
        <Sketch className="h-2 w-28 bg-foreground/20" />
        <span className="mt-1 h-2 rounded-full bg-muted" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {[0, 1].map((index) => (
          <div
            key={index}
            className="flex flex-col gap-1.5 rounded-lg border bg-card p-2.5"
          >
            <Sketch className="w-12" />
            <Sketch className="w-full bg-foreground/5" />
            <Sketch className="w-3/4 bg-foreground/5" />
          </div>
        ))}
      </div>
    </div>
  )
}

const DESKTOP_SEARCH_MARKS = [
  500, 1250, 1400, 1800, 1950, 2100, 2250, 2900,
] as const

function DesktopNavigation() {
  const reduce = useReducedMotion()
  const phase = useScene(DESKTOP_SEARCH_MARKS)
  const open = phase >= 3
  const typed = Math.max(0, Math.min(QUERY.length, phase - 3))

  return (
    <Stage className="aspect-16/9">
      <DesktopWindow
        active="Dashboard"
        title="Dashboard"
        overlay={
          <AnimatePresence>
            {open ? (
              <>
                <motion.span
                  key="backdrop"
                  className="absolute inset-0 z-30 bg-black/10"
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                />
                <motion.div
                  key="palette"
                  className="absolute top-[14%] left-1/2 z-40 w-[62%] -translate-x-1/2"
                >
                  <motion.div
                    className="overflow-hidden rounded-lg bg-popover shadow-lg ring-1 ring-foreground/10"
                    {...popIn(reduce)}
                  >
                    <SearchResults typed={typed} />
                  </motion.div>
                </motion.div>
              </>
            ) : null}
          </AnimatePresence>
        }
      >
        <QuietPage />
      </DesktopWindow>
      <Cursor
        target={phase >= 8 ? "result" : phase >= 1 ? "search-trigger" : null}
        pressed={phase === 2}
      />
    </Stage>
  )
}

const MOBILE_NAV_MARKS = [600, 800, 2300, 2900, 3100] as const

function MobileNavigation() {
  const reduce = useReducedMotion()
  const phase = useScene(MOBILE_NAV_MARKS)
  const menuOpen = phase === 2
  const searchOpen = phase >= 5

  return (
    <Stage className="h-full">
      <PhoneScreen
        overlay={
          <AnimatePresence>
            {menuOpen ? (
              <motion.div key="menu" className="absolute inset-0 z-30">
                <motion.span
                  className="absolute inset-0 bg-black/20"
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                />
                <motion.div
                  className="absolute inset-y-0 left-0 flex w-[72%] flex-col gap-2 bg-sidebar p-3 pt-4 shadow-lg"
                  initial={reduce ? false : { transform: "translateX(-100%)" }}
                  animate={{ transform: "translateX(0%)" }}
                  exit={{
                    transform: "translateX(-100%)",
                    transition: { duration: 0.22, ease: easeOutStrong },
                  }}
                  transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
                >
                  <span className="px-1 text-[11px] font-semibold">
                    {ORGANIZATION}
                  </span>
                  {platformNav.map((item, index) => (
                    <span
                      key={item.href}
                      className={cn(
                        "flex h-7 items-center gap-2 rounded-md px-2 text-[11px]",
                        index === 0 &&
                          "bg-sidebar-accent font-medium shadow-[inset_2px_0_0_var(--brand)]"
                      )}
                    >
                      <HugeiconsIcon
                        icon={item.icon}
                        strokeWidth={2}
                        className="size-3.5 shrink-0"
                      />
                      {item.title}
                    </span>
                  ))}
                </motion.div>
              </motion.div>
            ) : null}
            {searchOpen ? (
              <MockSheet key="search" className="px-1.5">
                <SearchResults typed={QUERY.length} />
              </MockSheet>
            ) : null}
          </AnimatePresence>
        }
      >
        <div className="px-3">
          <QuietPage />
        </div>
      </PhoneScreen>
      {phase === 1 ? <Touch key="menu" target="dock-menu" /> : null}
      {phase === 4 ? <Touch key="search" target="dock-search" /> : null}
    </Stage>
  )
}

export function NavigationScene({ device }: SceneProps) {
  return device === "desktop" ? <DesktopNavigation /> : <MobileNavigation />
}

/* ------------------------------------------------------------------------ */
/* Dashboard                                                                */
/* ------------------------------------------------------------------------ */

type BarBlock = { start: number; end: number; tone: EventTone; past?: boolean }

const DAY_START = 8
const DAY_END = 18
const NOW = 14.6

const BAR: BarBlock[] = [
  { start: 9, end: 10, tone: "sage", past: true },
  { start: 10.5, end: 11.5, tone: "session", past: true },
  { start: 14, end: 15, tone: "rose" },
  { start: 15.5, end: 16.5, tone: "meeting" },
  { start: 17, end: 18, tone: "internal" },
]

function at(hour: number) {
  return `${((hour - DAY_START) / (DAY_END - DAY_START)) * 100}%`
}

const TODAY_MARKS = [1400] as const

export function TodayScene({ device }: SceneProps) {
  const reduce = useReducedMotion()
  const phase = useScene(TODAY_MARKS, 3200)
  const confirmed = phase >= 1

  const content = (
    <div className="flex flex-col gap-2 p-3">
      <div className="flex flex-col gap-2.5 rounded-xl border bg-card p-3 shadow-xs">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[10px] font-medium text-muted-foreground">
            Agora
          </span>
          <span className="text-[9.5px] text-muted-foreground tabular-nums">
            termina em 25 min
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-sm leading-tight font-semibold tracking-tight">
            Marina Cotrim
          </span>
          <span className="text-[10px] text-muted-foreground tabular-nums">
            Sessão 3 de 8, 14:00 – 15:00
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <div className="relative h-2.5 animate-bar-draw rounded-full bg-muted">
            {BAR.map((block) => (
              <span
                key={block.start}
                data-event-tone={block.tone}
                className={cn(
                  "absolute inset-y-0 rounded-full bg-(--event-accent)",
                  block.past && "opacity-40"
                )}
                style={{
                  left: at(block.start),
                  width: `calc(${at(block.end)} - ${at(block.start)} - 2px)`,
                }}
              />
            ))}
            <span
              className="absolute -inset-y-1 w-0.5 animate-bar-marker rounded-full bg-calendar-now"
              style={{ left: at(NOW) }}
            />
          </div>
          <div className="flex justify-between text-[8.5px] text-muted-foreground tabular-nums">
            <span>8h</span>
            <span>13h</span>
            <span>18h</span>
          </div>
        </div>
      </div>

      <div
        className={cn(
          "grid gap-2",
          device === "desktop" ? "grid-cols-[3fr_2fr]" : "grid-cols-1"
        )}
      >
        <div className="flex flex-col gap-1.5 rounded-xl border bg-card p-2.5 shadow-xs">
          <span className="text-[10px] font-medium text-muted-foreground">
            Confirmações de hoje
          </span>
          {[
            { name: "Tiago Lemos", time: "15:30", tone: "meeting", live: true },
            {
              name: "Lia Campos",
              time: "17:00",
              tone: "internal",
              live: false,
            },
          ].map((row) => {
            const done = row.live ? confirmed : false

            return (
              <span key={row.name} className="flex items-center gap-2">
                <MockAvatar
                  name={row.name}
                  tone={row.tone as EventTone}
                  className="size-5 text-[9px]"
                />
                <span className="min-w-0 flex-1 truncate text-[10px] font-medium">
                  {row.name}
                </span>
                <span className="text-[9px] text-muted-foreground tabular-nums">
                  {row.time}
                </span>
                <span className="relative flex h-4 w-16 justify-end">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={String(done)}
                      className={cn(
                        "inline-flex h-4 items-center gap-0.5 rounded-full px-1.5 text-[8.5px] font-medium",
                        done
                          ? "bg-brand-muted text-brand-muted-foreground"
                          : "bg-muted text-muted-foreground"
                      )}
                      {...popIn(reduce)}
                    >
                      {done ? (
                        <HugeiconsIcon
                          icon={Tick02Icon}
                          strokeWidth={2.5}
                          className="size-2.5"
                        />
                      ) : null}
                      {done ? "Confirmou" : "Aguardando"}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </span>
            )
          })}
        </div>
        <div className="flex flex-col gap-1.5 rounded-xl border bg-card p-2.5 shadow-xs">
          <span className="text-[10px] font-medium text-muted-foreground">
            Amanhã
          </span>
          <span className="text-[11px] font-semibold tracking-tight tabular-nums">
            4 eventos
          </span>
          <span className="text-[9px] text-muted-foreground tabular-nums">
            O primeiro às 09:00
          </span>
        </div>
      </div>
    </div>
  )

  return device === "desktop" ? (
    <Stage className="aspect-16/9">
      <DesktopWindow active="Dashboard" title="Dashboard">
        {content}
      </DesktopWindow>
    </Stage>
  ) : (
    <Stage className="h-full">
      <PhoneScreen>{content}</PhoneScreen>
    </Stage>
  )
}

/* ------------------------------------------------------------------------ */
/* Clientes                                                                 */
/* ------------------------------------------------------------------------ */

const TABS = ["Agenda", "Pagamentos", "Histórico", "Documentos", "Anamnese"]

const CUSTOMER_MARKS = [1700, 3400, 5100] as const

function CustomerTab({ tab }: { tab: number }) {
  const reduce = useReducedMotion()

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={tab}
        className="flex flex-col gap-1.5"
        initial={
          reduce
            ? false
            : { opacity: 0, transform: "translateY(6px)", filter: "blur(3px)" }
        }
        animate={{
          opacity: 1,
          transform: "translateY(0px)",
          filter: "blur(0px)",
        }}
        exit={{
          opacity: 0,
          transform: "translateY(-4px)",
          filter: "blur(3px)",
          transition: { duration: 0.12 },
        }}
        transition={{ duration: 0.28, ease: easeOutStrong }}
      >
        {tab === 0 ? (
          <>
            {[
              {
                date: "qua, 30/09",
                time: "14:00",
                title: "Sessão 3 de 8",
                next: true,
              },
              {
                date: "qua, 23/09",
                time: "14:00",
                title: "Sessão 2 de 8",
                next: false,
              },
              {
                date: "qua, 16/09",
                time: "14:00",
                title: "Avaliação inicial",
                next: false,
              },
            ].map((row) => (
              <span
                key={row.date}
                className={cn(
                  "flex items-center gap-2 rounded-lg border bg-card px-2 py-1.5",
                  !row.next && "opacity-60"
                )}
              >
                <span className="w-14 shrink-0 text-[9px] text-muted-foreground tabular-nums">
                  {row.date}
                </span>
                <MockEvent
                  tone="rose"
                  title={row.title}
                  compact
                  className="h-5 flex-1"
                />
                {row.next ? (
                  <span className="rounded-full bg-brand-muted px-1.5 py-0.5 text-[8.5px] font-medium text-brand-muted-foreground">
                    Próximo
                  </span>
                ) : null}
              </span>
            ))}
          </>
        ) : null}
        {tab === 1 ? (
          <>
            <span className="grid grid-cols-3 gap-1.5">
              {[
                { label: "Vencido", value: 0 },
                { label: "A vencer", value: 360 },
                { label: "Recebido", value: 540 },
              ].map((item) => (
                <span
                  key={item.label}
                  className="flex flex-col gap-0.5 rounded-lg border bg-card px-2 py-1.5"
                >
                  <span className="text-[8.5px] text-muted-foreground">
                    {item.label}
                  </span>
                  <span className="text-[11px] font-semibold tabular-nums">
                    {brl(item.value)}
                  </span>
                </span>
              ))}
            </span>
            {["Sessão 4 de 8", "Sessão 5 de 8"].map((title) => (
              <span
                key={title}
                className="flex items-center gap-2 rounded-lg border bg-card px-2 py-1.5 text-[10px]"
              >
                <span className="flex-1 truncate">{title}</span>
                <span className="tabular-nums">{brl(180)}</span>
                <MockButton variant="outline" size="xs" className="h-5">
                  Pagar
                </MockButton>
              </span>
            ))}
          </>
        ) : null}
        {tab === 2 ? (
          <span className="flex flex-col gap-1.5 rounded-lg border bg-card p-2">
            <span className="text-[9px] text-muted-foreground tabular-nums">
              23 de setembro
            </span>
            <span className="text-[10px] leading-snug text-pretty">
              Relatou menos dor ao acordar. Manter os exercícios em casa e
              reavaliar na próxima sessão.
            </span>
            <span className="flex w-fit items-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-[8.5px] text-muted-foreground">
              <HugeiconsIcon
                icon={File02Icon}
                strokeWidth={2}
                className="size-2.5"
              />
              exame-lombar.pdf
            </span>
          </span>
        ) : null}
        {tab === 3 ? (
          <span className="grid grid-cols-3 gap-1.5">
            {["termo.pdf", "raio-x.jpg", "receita.pdf"].map((name) => (
              <span
                key={name}
                className="flex flex-col gap-1 rounded-lg border bg-card p-1.5"
              >
                <span className="flex aspect-4/3 items-center justify-center rounded-md bg-muted">
                  <HugeiconsIcon
                    icon={File02Icon}
                    strokeWidth={2}
                    className="size-3.5 text-muted-foreground"
                  />
                </span>
                <span className="truncate text-[8.5px]">{name}</span>
              </span>
            ))}
          </span>
        ) : null}
      </motion.div>
    </AnimatePresence>
  )
}

export function CustomersScene({ device }: SceneProps) {
  const reduce = useReducedMotion()
  const phase = useScene(CUSTOMER_MARKS, 1700)
  const tab = phase
  const isDesktop = device === "desktop"

  const content = (
    <div className="flex h-full flex-col gap-2.5 p-3">
      <div className="flex items-center gap-2">
        <MockAvatar name="Marina Cotrim" tone="rose" className="size-7" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-semibold tracking-tight">
            Marina Cotrim
          </span>
          <span className="block truncate text-[9px] text-muted-foreground tabular-nums">
            (11) 98765-4321
          </span>
        </span>
        {isDesktop ? (
          <MockButton variant="outline" size="xs">
            Editar <MockKbd>E</MockKbd>
          </MockButton>
        ) : null}
      </div>

      <LayoutGroup id="guide-customer-tabs">
        <div className="relative flex gap-3 overflow-hidden border-b text-[10px]">
          {TABS.map((label, index) => (
            <span
              key={label}
              data-target={`tab-${index}`}
              className={cn(
                "relative flex shrink-0 items-center gap-1 pb-1.5 transition-colors duration-200",
                index === tab
                  ? "font-medium text-foreground"
                  : "text-muted-foreground"
              )}
            >
              {label}
              {index === tab ? (
                <motion.span
                  layoutId="guide-customer-tab"
                  className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-foreground"
                  transition={
                    reduce
                      ? { duration: 0 }
                      : { type: "spring", duration: 0.35, bounce: 0 }
                  }
                />
              ) : null}
            </span>
          ))}
        </div>
      </LayoutGroup>

      <div className="relative min-h-0 flex-1">
        <CustomerTab tab={tab} />
      </div>

      {isDesktop && phase > 0 ? (
        <AnimatePresence mode="popLayout">
          <motion.span
            key={phase}
            className="absolute right-3 bottom-3 inline-flex size-7 items-center justify-center rounded-md border-b-2 bg-card font-heading text-xs font-semibold shadow-md ring-1 ring-border"
            initial={
              reduce
                ? false
                : { opacity: 0, transform: "translateY(4px) scale(0.96)" }
            }
            animate={{
              opacity: [1, 1, 0],
              transform: [
                "translateY(0px) scale(1)",
                "translateY(1px) scale(0.96)",
                "translateY(0px) scale(1)",
              ],
            }}
            transition={{
              duration: 1.2,
              times: [0, 0.2, 1],
              ease: easeOutStrong,
            }}
          >
            {tab + 1}
          </motion.span>
        </AnimatePresence>
      ) : null}
    </div>
  )

  return isDesktop ? (
    <Stage className="aspect-16/9">
      <DesktopWindow active="Clientes" title="Marina Cotrim">
        {content}
      </DesktopWindow>
    </Stage>
  ) : (
    <Stage className="h-full">
      <PhoneScreen>{content}</PhoneScreen>
      {phase > 0 ? <Touch key={phase} target={`tab-${tab}`} /> : null}
    </Stage>
  )
}

/* ------------------------------------------------------------------------ */
/* Funcionalidades                                                          */
/* ------------------------------------------------------------------------ */

const FEATURES = [
  { title: "Fila de espera", description: "Quem chegou aparece aguardando." },
  {
    title: "Pacotes de sessões",
    description: "Um período vendido de uma vez.",
  },
  {
    title: "Confirmação de eventos",
    description: "Um link no WhatsApp para confirmar.",
  },
  { title: "Anamnese", description: "Ficha clínica para imprimir e assinar." },
]

const FEATURE_MARKS = [500, 850, 1350, 1700, 2200, 2550, 3050, 3400] as const

export function FeaturesScene({ device }: SceneProps) {
  const phase = useScene(FEATURE_MARKS, 2400)
  const reached = Math.ceil(phase / 2)
  const pressed = phase > 0 && phase % 2 === 0
  const on = Math.floor(phase / 2)
  const isDesktop = device === "desktop"

  const content = (
    <div className="flex flex-col gap-2 p-3">
      <span className="flex flex-col gap-0.5">
        <span className="text-xs font-semibold tracking-tight">
          Funcionalidades
        </span>
        <span className="text-[9.5px] text-muted-foreground">
          Recursos opcionais. Ligue só o que faz parte da sua rotina.
        </span>
      </span>
      <div className="flex flex-col divide-y rounded-xl border bg-card shadow-xs">
        {FEATURES.map((feature, index) => (
          <span
            key={feature.title}
            className="flex items-center gap-3 px-2.5 py-2"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[10px] font-medium">
                {feature.title}
              </span>
              <span className="block truncate text-[9px] text-muted-foreground">
                {feature.description}
              </span>
            </span>
            <span data-target={`switch-${index + 1}`}>
              <MockSwitch on={index < on} />
            </span>
          </span>
        ))}
      </div>
    </div>
  )

  return isDesktop ? (
    <Stage className="aspect-16/9">
      <DesktopWindow title="Configurações">{content}</DesktopWindow>
      <Cursor
        target={reached > 0 ? `switch-${reached}` : null}
        pressed={pressed}
      />
    </Stage>
  ) : (
    <Stage className="h-full">
      <PhoneScreen>{content}</PhoneScreen>
      {pressed ? <Touch key={phase} target={`switch-${reached}`} /> : null}
    </Stage>
  )
}

/* ------------------------------------------------------------------------ */
/* Atalhos (computador)                                                     */
/* ------------------------------------------------------------------------ */

const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: ["F"], label: "Buscar em qualquer página" },
  { keys: ["mod", "K"], label: "Buscar de dentro de um campo" },
  { keys: ["mod", "B"], label: "Recolher o menu" },
  { keys: ["N"], label: "Novo cliente, evento ou transação" },
  { keys: ["T"], label: "Voltar para hoje no calendário" },
  { keys: ["←", "→"], label: "Período anterior e seguinte" },
  { keys: ["1", "5"], label: "Abas da ficha do cliente" },
  { keys: ["E"], label: "Editar o cliente aberto" },
]

const SHORTCUT_MARKS = SHORTCUTS.map((_, index) => 400 + index * 650)

export function ShortcutsScene() {
  const isMac = useIsMac()
  const phase = useScene(SHORTCUT_MARKS, 900)
  const lit = phase - 1

  return (
    <Stage className="aspect-16/9">
      <div className="absolute inset-3 grid grid-cols-2 content-center gap-x-3 gap-y-1.5">
        {SHORTCUTS.map((shortcut, index) => {
          const active = index === lit

          return (
            <span
              key={shortcut.label}
              className={cn(
                "flex items-center gap-2.5 rounded-lg border bg-card px-2.5 py-2 transition-[box-shadow,border-color] duration-200",
                active ? "border-brand/40 shadow-sm" : "shadow-xs"
              )}
            >
              <span className="flex shrink-0 items-center gap-1">
                {shortcut.keys.map((key, keyIndex) => (
                  <span key={key} className="flex items-center gap-1">
                    {keyIndex > 0 && key === "5" ? (
                      <span className="text-[9px] text-muted-foreground">
                        a
                      </span>
                    ) : null}
                    <span
                      className={cn(
                        "inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-b-2 bg-background px-1 font-heading text-[10px] font-semibold transition-[translate,background-color,color] duration-150 ease-out-strong",
                        active && "translate-y-px bg-foreground text-background"
                      )}
                    >
                      {key === "mod" ? (isMac ? "⌘" : "Ctrl") : key}
                    </span>
                  </span>
                ))}
              </span>
              <span
                className={cn(
                  "min-w-0 truncate text-[10px] transition-colors duration-200",
                  active ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {shortcut.label}
              </span>
            </span>
          )
        })}
      </div>
    </Stage>
  )
}

/* ------------------------------------------------------------------------ */
/* Folhas (celular)                                                         */
/* ------------------------------------------------------------------------ */

const SHEET_MARKS = [500, 700, 2100, 3100] as const

export function SheetsScene() {
  const reduce = useReducedMotion()
  // Reduced motion rests with the sheet up: the finished frame has none.
  const phase = useScene(SHEET_MARKS, 1300, 2)
  const visible = phase >= 2 && phase < 4
  const dragging = phase === 3

  return (
    <Stage className="h-full">
      <PhoneScreen
        overlay={
          <AnimatePresence>
            {visible ? (
              <motion.div key="sheet" className="absolute inset-0 z-30">
                <motion.span
                  className="absolute inset-0 bg-black/20"
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: dragging ? 0 : 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: dragging ? 0.8 : 0.3 }}
                />
                <motion.div
                  className="absolute inset-x-0 bottom-0 flex flex-col gap-2 rounded-t-[1.1rem] bg-popover px-3 pb-4 ring-1 ring-foreground/10"
                  initial={reduce ? false : { transform: "translateY(100%)" }}
                  animate={{
                    transform: dragging ? "translateY(105%)" : "translateY(0%)",
                  }}
                  exit={{ transform: "translateY(105%)" }}
                  transition={
                    dragging
                      ? { duration: 0.9, ease: easeOutStrong, delay: 0.1 }
                      : { duration: 0.45, ease: [0.32, 0.72, 0, 1] }
                  }
                >
                  <span
                    data-target="sheet-handle"
                    className="mx-auto my-1.5 h-1 w-7 shrink-0 rounded-full bg-muted-foreground/25"
                  />
                  <span className="text-xs font-semibold tracking-tight">
                    Editar cliente
                  </span>
                  {["Nome", "Telefone", "E-mail"].map((label, index) => (
                    <span key={label} className="flex flex-col gap-1">
                      <span className="text-[9px] font-medium text-muted-foreground">
                        {label}
                      </span>
                      <span className="flex h-7 items-center rounded-md border bg-background px-2 text-[10px]">
                        {
                          [
                            "Marina Cotrim",
                            "(11) 98765-4321",
                            "marina@email.com",
                          ][index]
                        }
                      </span>
                    </span>
                  ))}
                  <span className="mt-1 flex h-8 items-center justify-center rounded-md bg-primary text-[10px] font-medium text-primary-foreground">
                    Salvar
                  </span>
                </motion.div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        }
      >
        <div className="flex flex-col gap-1.5 p-3">
          <span className="text-xs font-semibold tracking-tight">Clientes</span>
          {[
            { name: "Beatriz Nogueira", tone: "session" },
            { name: "Marina Cotrim", tone: "rose" },
            { name: "Rafael Duarte", tone: "sage" },
            { name: "Tiago Lemos", tone: "meeting" },
          ].map((row) => (
            <span
              key={row.name}
              data-target={row.name === "Marina Cotrim" ? "row" : undefined}
              className="flex items-center gap-2 rounded-lg border bg-card px-2 py-1.5"
            >
              <MockAvatar
                name={row.name}
                tone={row.tone as EventTone}
                className="size-5 text-[9px]"
              />
              <span className="min-w-0 flex-1 truncate text-[10px] font-medium">
                {row.name}
              </span>
            </span>
          ))}
        </div>
      </PhoneScreen>
      {phase === 1 ? <Touch key="tap" target="row" /> : null}
      {dragging ? <Touch key="drag" target="sheet-handle" kind="drag" /> : null}
    </Stage>
  )
}

/* ------------------------------------------------------------------------ */
/* Pronto                                                                   */
/* ------------------------------------------------------------------------ */

const CHECKLIST = [
  { icon: UserGroupIcon, label: "Clientes cadastrados" },
  { icon: Calendar03Icon, label: "Agenda marcada" },
  { icon: Wallet01Icon, label: "Pagamentos ligados" },
  { icon: ChartIcon, label: "Mês fechado" },
]

const READY_MARKS = CHECKLIST.map((_, index) => 350 + index * 420)

export function ReadyScene({ device }: SceneProps) {
  const reduce = useReducedMotion()
  const phase = useScene(READY_MARKS, 3000)

  return (
    <Stage className={device === "desktop" ? "aspect-16/9" : "h-full"}>
      <div className="absolute inset-0 grid place-items-center p-4">
        <div className="flex w-full max-w-72 flex-col gap-1 rounded-2xl border bg-card p-2.5 shadow-[0_1px_2px_-1px_oklch(0_0_0/0.1),0_16px_40px_-24px_oklch(0_0_0/0.25)]">
          <span className="px-2 pt-1 pb-2 text-[11px] font-medium text-muted-foreground">
            {ORGANIZATION}
          </span>
          {CHECKLIST.map((item, index) => {
            const done = phase > index

            return (
              <span
                key={item.label}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2 py-2 transition-colors duration-300",
                  done && "bg-muted/60"
                )}
              >
                <HugeiconsIcon
                  icon={item.icon}
                  strokeWidth={2}
                  className="size-3.5 shrink-0 text-muted-foreground"
                />
                <span className="flex-1 text-xs font-medium">{item.label}</span>
                <span
                  className={cn(
                    "flex size-4 items-center justify-center rounded-full transition-colors duration-200",
                    done
                      ? "bg-foreground text-background"
                      : "ring-1 ring-border"
                  )}
                >
                  {done ? (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={3}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-2.5"
                    >
                      <motion.path
                        d="M20 6 9 17l-5-5"
                        initial={reduce ? false : { pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.3, ease: easeOutStrong }}
                      />
                    </svg>
                  ) : null}
                </span>
              </span>
            )
          })}
        </div>
      </div>
    </Stage>
  )
}
