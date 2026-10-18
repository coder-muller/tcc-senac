"use client"

import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Menu09Icon, SearchIcon } from "@hugeicons/core-free-icons"

import { cn } from "@/lib/utils"
import { platformNav } from "@/components/layout/nav-items"
import { MockKbd } from "@/components/marketing/mock"
import { easeOutStrong } from "@/components/marketing/motion"
import { useSequence } from "@/components/marketing/use-sequence"

/**
 * The guide speaks the landing's mock language: real names, real event tones,
 * the app's own chrome, all drawn from tokens so it ages with the theme. What
 * it adds is a hand — a cursor on a computer, a fingertip on a phone — that
 * performs the step the text describes, so the reader watches it done once
 * before doing it.
 */

export type Device = "desktop" | "mobile"

export type SceneProps = { device: Device }

/** The company every scene belongs to, so the chrome reads as one account. */
export const ORGANIZATION = "Studio Aurora"

/**
 * A scene walks its phases once, rests on the finished picture, then plays
 * again: the guide is read at the reader's pace, and a loop means nobody has
 * to catch the first take.
 */
export function useScene(
  marks: readonly number[],
  loopAfter = 2600,
  rest?: number
) {
  return useSequence(marks, true, { loopAfter, rest })
}

const StageContext = createContext<RefObject<HTMLDivElement | null> | null>(
  null
)

/**
 * The frame a scene plays in. It is the coordinate space for the hand: the
 * cursor and the fingertip find their targets by measuring against it.
 */
export function Stage({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)

  return (
    <StageContext.Provider value={ref}>
      <div
        ref={ref}
        aria-hidden
        className={cn(
          "relative isolate overflow-hidden rounded-2xl border bg-muted/50 select-none",
          // A faint dot grid, the paper the mock sits on.
          "bg-[radial-gradient(circle_at_1px_1px,var(--color-border)_1px,transparent_0)] bg-size-[14px_14px]",
          className
        )}
      >
        {children}
      </div>
    </StageContext.Provider>
  )
}

type Point = { x: number; y: number }

/**
 * Where `[data-target=name]` sits inside the stage, in the stage's own
 * unscaled pixels. The dialog zooms in as it opens, so the measured rect is
 * divided by the stage's current scale instead of trusted as is.
 */
function usePoint(target: string | null, anchor: "center" | "inside") {
  const stageRef = useContext(StageContext)
  const [point, setPoint] = useState<Point | null>(null)

  useLayoutEffect(() => {
    const stage = stageRef?.current

    if (!stage || !target) return

    const element = stage.querySelector<HTMLElement>(
      `[data-target="${target}"]`
    )

    if (!element) return

    const stageRect = stage.getBoundingClientRect()
    const rect = element.getBoundingClientRect()
    const scale = stageRect.width / stage.offsetWidth || 1
    const x =
      anchor === "center"
        ? rect.left + rect.width / 2
        : rect.left + Math.min(rect.width * 0.35, 28)

    setPoint({
      x: (x - stageRect.left) / scale,
      y: (rect.top + rect.height / 2 - stageRect.top) / scale,
    })
  }, [stageRef, target, anchor])

  return target ? point : null
}

/**
 * The mouse. It glides between targets on a damped spring, dips when it
 * clicks, and leaves a ring where the click landed. Reduced motion takes the
 * hand away and leaves the finished picture.
 */
export function Cursor({
  target,
  pressed = false,
}: {
  target: string | null
  pressed?: boolean
}) {
  const reduce = useReducedMotion()
  const point = usePoint(target, "inside")

  if (reduce || !point) return null

  return (
    <motion.div
      className="pointer-events-none absolute top-0 left-0 z-50"
      initial={{
        opacity: 0,
        transform: `translate(${point.x + 24}px, ${point.y + 32}px)`,
      }}
      animate={{
        opacity: 1,
        transform: `translate(${point.x}px, ${point.y}px)`,
      }}
      transition={{
        transform: { type: "spring", duration: 0.7, bounce: 0 },
        opacity: { duration: 0.2 },
      }}
    >
      <AnimatePresence>
        {pressed ? (
          <motion.span
            key="ring"
            className="absolute -top-4 -left-4 size-8 rounded-full border-2 border-brand/60"
            initial={{ opacity: 0.9, transform: "scale(0.4)" }}
            animate={{ opacity: 0, transform: "scale(1)" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: easeOutStrong }}
          />
        ) : null}
      </AnimatePresence>
      <motion.svg
        viewBox="0 0 16 20"
        className="relative -top-0.5 -left-0.5 h-5 w-4 drop-shadow-[0_2px_3px_oklch(0_0_0/0.25)]"
        style={{ transformOrigin: "top left" }}
        animate={{ transform: pressed ? "scale(0.86)" : "scale(1)" }}
        transition={{ duration: 0.12, ease: easeOutStrong }}
      >
        <path
          d="M1.5 1.5v14.2l3.6-3.4 2.4 5.6 2.6-1.1-2.4-5.5h5z"
          className="fill-foreground stroke-background"
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
      </motion.svg>
    </motion.div>
  )
}

/**
 * A fingertip. It is not a pointer that travels — a finger lifts and lands —
 * so it appears where it touches. A tap swells and fades; a hold keeps the
 * disc down while a ring closes around it.
 */
export function Touch({
  target,
  kind = "tap",
}: {
  target: string | null
  kind?: "tap" | "hold" | "drag"
}) {
  const reduce = useReducedMotion()
  const point = usePoint(target, "center")

  if (reduce || !point) return null

  return (
    <motion.span
      key={`${target}-${kind}`}
      className="pointer-events-none absolute z-50 size-9 rounded-full bg-foreground/20 ring-1 ring-foreground/25 backdrop-blur-[1px]"
      style={{ left: point.x - 18, top: point.y - 18 }}
      initial={{ opacity: 0, transform: "scale(0.6)" }}
      animate={
        kind === "tap"
          ? {
              opacity: [0, 1, 0],
              transform: ["scale(0.6)", "scale(1)", "scale(1.25)"],
            }
          : kind === "drag"
            ? {
                opacity: [0, 1, 1, 0],
                transform: [
                  "translateY(0px) scale(0.8)",
                  "translateY(0px) scale(1)",
                  "translateY(96px) scale(1)",
                  "translateY(110px) scale(1.1)",
                ],
              }
            : { opacity: 1, transform: "scale(1)" }
      }
      transition={
        kind === "tap"
          ? { duration: 0.55, ease: easeOutStrong }
          : kind === "drag"
            ? { duration: 0.9, ease: easeOutStrong, times: [0, 0.15, 0.8, 1] }
            : { duration: 0.2, ease: easeOutStrong }
      }
    >
      {kind === "hold" ? (
        <svg viewBox="0 0 40 40" className="absolute -inset-1.5 -rotate-90">
          <motion.circle
            cx="20"
            cy="20"
            r="18"
            fill="none"
            strokeWidth="2"
            className="stroke-foreground/60"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6, ease: "linear" }}
          />
        </svg>
      ) : null}
    </motion.span>
  )
}

/**
 * The web app on a computer, at a glance: the sidebar with the organization,
 * the search trigger and the nav, and the page beside it. The nav row for the
 * area the step talks about is the active one, steel bar and all.
 */
export function DesktopWindow({
  active,
  title,
  children,
  overlay,
  className,
}: {
  active?: string
  title: string
  children: ReactNode
  /** Dialogs and the palette, drawn over the whole window like the real ones. */
  overlay?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "absolute inset-3 flex overflow-hidden rounded-xl border bg-background text-foreground shadow-[0_1px_2px_-1px_oklch(0_0_0/0.1),0_16px_40px_-24px_oklch(0_0_0/0.25)]",
        className
      )}
    >
      <div className="flex w-[30%] max-w-40 shrink-0 flex-col gap-2 border-r bg-sidebar p-2">
        <div className="flex items-center gap-1.5 px-1 py-0.5">
          <span className="flex size-4 shrink-0 items-center justify-center rounded-[5px] bg-foreground font-heading text-[8px] font-semibold text-background">
            S
          </span>
          <span className="truncate text-[10px] font-semibold">
            {ORGANIZATION}
          </span>
        </div>
        <span
          data-target="search-trigger"
          className="flex h-5 items-center gap-1.5 rounded-md border bg-background px-1.5 text-[9px] text-muted-foreground"
        >
          <HugeiconsIcon
            icon={SearchIcon}
            strokeWidth={2}
            className="size-2.5 shrink-0"
          />
          <span className="flex-1 truncate">Buscar</span>
          <MockKbd>F</MockKbd>
        </span>
        <div className="flex flex-col gap-0.5">
          {platformNav.map((item) => {
            const isActive = item.title === active

            return (
              <span
                key={item.href}
                data-target={`nav-${item.href.slice(1)}`}
                className={cn(
                  "flex h-5 items-center gap-1.5 rounded-md px-1.5 text-[9.5px]",
                  isActive
                    ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground shadow-[inset_2px_0_0_var(--brand)]"
                    : "text-sidebar-foreground/80"
                )}
              >
                <HugeiconsIcon
                  icon={item.icon}
                  strokeWidth={2}
                  className="size-2.5 shrink-0"
                />
                <span className="truncate">{item.title}</span>
              </span>
            )
          })}
        </div>
        <div className="mt-auto flex items-center gap-1.5 border-t px-1 pt-2">
          <span className="size-3.5 shrink-0 rounded-full bg-muted ring-1 ring-border" />
          <span className="truncate text-[9px] text-muted-foreground">
            Você
          </span>
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-7 shrink-0 items-center gap-1.5 border-b px-3 text-[10px]">
          <span className="text-muted-foreground">{ORGANIZATION}</span>
          <span className="text-muted-foreground/60">/</span>
          <span className="font-medium">{title}</span>
        </div>
        <div className="relative min-h-0 flex-1">{children}</div>
      </div>
      {overlay}
    </div>
  )
}

/**
 * A dialog over the desktop window: the backdrop dims, the card scales up
 * from 0.96 and never from nothing.
 */
export function MockDialog({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const reduce = useReducedMotion()

  return (
    <>
      <motion.span
        className="absolute inset-0 z-30 bg-black/10"
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.15 } }}
        transition={{ duration: 0.2 }}
      />
      <div className="absolute inset-0 z-40 flex items-center justify-center p-4">
        <motion.div
          className={cn(
            "flex w-[min(15rem,70%)] flex-col gap-2.5 rounded-lg bg-popover p-3 text-[10px] shadow-lg ring-1 ring-foreground/10",
            className
          )}
          initial={reduce ? false : { opacity: 0, transform: "scale(0.96)" }}
          animate={{ opacity: 1, transform: "scale(1)" }}
          exit={{
            opacity: 0,
            transform: "scale(0.98)",
            transition: { duration: 0.15, ease: easeOutStrong },
          }}
          transition={{ duration: 0.22, ease: easeOutStrong }}
        >
          {children}
        </motion.div>
      </div>
    </>
  )
}

/** A form field inside a mock dialog or sheet: label above, value in a box. */
export function MockField({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <span className={cn("flex flex-col gap-1", className)}>
      <span className="text-[9px] font-medium text-muted-foreground">
        {label}
      </span>
      <span className="flex h-6 items-center gap-1.5 rounded-md border bg-background px-2 text-[10px]">
        {children}
      </span>
    </span>
  )
}

/** A switch as the app draws it: steel when on, the thumb sliding across. */
export function MockSwitch({ on }: { on: boolean }) {
  return (
    <span
      className={cn(
        "relative inline-flex h-3.5 w-6 shrink-0 items-center rounded-full p-px transition-colors duration-200",
        on ? "bg-brand" : "bg-input"
      )}
    >
      <span
        className={cn(
          "block size-3 rounded-full bg-background shadow-xs transition-transform duration-200 ease-out-strong",
          on ? "translate-x-2.5" : "translate-x-0"
        )}
      />
    </span>
  )
}

/**
 * The app on a phone, drawn smaller than the phone it is shown on. The header
 * carries only the organization and the floating dock is the way into the
 * menu and the search, exactly as in the real chrome.
 */
export function PhoneScreen({
  children,
  overlay,
  dock = true,
  className,
}: {
  children: ReactNode
  /** Sheets and menus, drawn above the dock like the real ones. */
  overlay?: ReactNode
  dock?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        "absolute inset-y-3 left-1/2 w-[min(18rem,calc(100%-1.5rem))] -translate-x-1/2 overflow-hidden rounded-[1.75rem] border bg-background text-foreground shadow-[0_1px_2px_-1px_oklch(0_0_0/0.1),0_24px_48px_-28px_oklch(0_0_0/0.35)]",
        className
      )}
    >
      {/* Drawn at the desktop mock's size and blown up by a fifth, so the
          words read on a real phone. A transform, not a resize: the hand
          measures what is on screen, so it still lands on its target. */}
      <div className="absolute top-0 left-0 flex h-[83.334%] w-[83.334%] origin-top-left scale-[1.2] flex-col">
        <div className="flex h-9 shrink-0 items-center gap-1.5 px-3.5">
          <span className="flex size-4 shrink-0 items-center justify-center rounded-[5px] bg-foreground font-heading text-[8px] font-semibold text-background">
            S
          </span>
          <span className="truncate text-[11px] font-semibold">
            {ORGANIZATION}
          </span>
        </div>
        <div className="relative min-h-0 flex-1 overflow-hidden">
          {children}
        </div>
        {dock ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-2.5 z-20 flex justify-center">
            <span className="flex h-8 items-center rounded-full border bg-popover/90 p-0.5 shadow-md backdrop-blur-md">
              <span
                data-target="dock-search"
                className="flex h-7 items-center gap-1 rounded-full px-2.5 text-[10px] text-muted-foreground"
              >
                <HugeiconsIcon
                  icon={SearchIcon}
                  strokeWidth={2}
                  className="size-3"
                />
                Buscar
              </span>
              <span className="mx-0.5 h-3.5 w-px bg-border" />
              <span
                data-target="dock-menu"
                className="flex size-7 items-center justify-center rounded-full"
              >
                <HugeiconsIcon
                  icon={Menu09Icon}
                  strokeWidth={2}
                  className="size-3.5"
                />
              </span>
            </span>
          </div>
        ) : null}
        {overlay}
      </div>
    </div>
  )
}

/** A sheet rising inside the phone mock, handle and all. */
export function MockSheet({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const reduce = useReducedMotion()

  return (
    <>
      <motion.span
        className="absolute inset-0 z-30 bg-black/20"
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.2 } }}
        transition={{ duration: 0.3 }}
      />
      <motion.div
        className={cn(
          "absolute inset-x-0 bottom-0 z-40 flex flex-col rounded-t-[1.1rem] bg-popover px-3 pb-3 shadow-[0_-8px_24px_-12px_oklch(0_0_0/0.25)] ring-1 ring-foreground/10",
          className
        )}
        initial={reduce ? false : { transform: "translateY(100%)" }}
        animate={{ transform: "translateY(0%)" }}
        exit={{
          transform: "translateY(100%)",
          transition: { duration: 0.25, ease: easeOutStrong },
        }}
        transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1] }}
      >
        <span className="mx-auto my-1.5 h-1 w-7 shrink-0 rounded-full bg-muted-foreground/25" />
        {children}
      </motion.div>
    </>
  )
}

/** Brazilian money, the way every money figure in the app is written. */
export function brl(value: number, options?: { signed?: boolean }) {
  const formatted = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.abs(value))

  if (!options?.signed) return formatted

  return `${value < 0 ? "−" : "+"} ${formatted}`
}
