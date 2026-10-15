"use client"

import { cn } from "@/lib/utils"
import {
  delay,
  enter,
  Figure,
} from "@/components/protected/guide/guide-figures"
import { GitHubIcon, GoogleIcon } from "@/components/auth/social-providers"
import { HugeiconsIcon } from "@hugeicons/react"
import { Tick02Icon } from "@hugeicons/core-free-icons"

/**
 * The same mini-mock language as the welcome guide, so the two dialogs read as
 * one voice. Each figure draws only the change it announces; everything around
 * it stays a quiet sketch.
 */

/** The new type and the steel accent, the first thing anyone notices. */
export function FreshLookFigure() {
  return (
    <Figure>
      <div className="absolute inset-0 grid grid-cols-7 grid-rows-4 gap-1 p-4">
        {Array.from({ length: 28 }).map((_, index) => (
          <span
            key={index}
            className={cn("rounded-xs bg-foreground/5 fade-in-0", enter)}
            style={delay(index * 10)}
          />
        ))}
      </div>
      <div className="absolute inset-0 flex items-center justify-center gap-5">
        <span
          className={cn(
            "font-heading text-6xl font-semibold tracking-tight fade-in-0 slide-in-from-bottom-3",
            enter
          )}
          style={delay(160)}
        >
          Aa
        </span>
        <span className="flex flex-col gap-1.5">
          {[
            "bg-brand",
            "bg-brand-muted ring-1 ring-border",
            "bg-foreground",
          ].map((swatch, index) => (
            <span
              key={swatch}
              className={cn(
                "h-3 w-10 rounded-full fade-in-0 slide-in-from-left-2",
                swatch,
                enter
              )}
              style={delay(320 + index * 80)}
            />
          ))}
        </span>
      </div>
    </Figure>
  )
}

const DAY_SEGMENTS = [
  { left: 4, width: 14, done: true },
  { left: 22, width: 10, done: true },
  { left: 38, width: 16, done: true },
  { left: 60, width: 12 },
  { left: 78, width: 14 },
]

/** The day inks itself in, the marker lands on now, and next comes up. */
export function TodayBarFigure() {
  return (
    <Figure className="p-4">
      <div className="flex h-full flex-col justify-center gap-3">
        <span className="h-2 w-2/5 rounded-full bg-foreground/25" />
        <div className="relative h-7 animate-bar-draw rounded-md bg-card ring-1 ring-border motion-reduce:animate-quiet-fade">
          {DAY_SEGMENTS.map((segment) => (
            <span
              key={segment.left}
              className={cn(
                "absolute inset-y-1 rounded-sm",
                segment.done ? "bg-foreground/20" : "bg-brand"
              )}
              style={{
                left: `${segment.left}%`,
                width: `${segment.width}%`,
              }}
            />
          ))}
          <span
            className="absolute -inset-y-1 w-0.5 animate-bar-marker rounded-full bg-calendar-now ring-2 ring-card motion-reduce:animate-quiet-fade"
            style={{ left: "57%" }}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <span
            className={cn(
              "flex items-center gap-2 rounded-md bg-card p-2 ring-1 ring-border fade-in-0 slide-in-from-bottom-2",
              enter
            )}
            style={delay(620)}
          >
            <span className="size-2 shrink-0 rounded-full bg-brand" />
            <span className="h-1.5 w-1/3 rounded-full bg-foreground/30" />
            <span className="ml-auto h-1.5 w-8 rounded-full bg-foreground/15" />
          </span>
          <span
            className={cn(
              "flex items-center gap-2 px-2 py-1 opacity-60 fade-in-0",
              enter
            )}
            style={delay(760)}
          >
            <span className="h-1.5 w-10 rounded-full bg-foreground/20" />
            <span className="h-1.5 w-1/4 rounded-full bg-foreground/10" />
          </span>
        </div>
      </div>
    </Figure>
  )
}

/** The event opens over the week, with its actions as tiles under it. */
export function EventDetailsFigure() {
  return (
    <Figure className="grid place-items-center p-4">
      <div className="absolute inset-0 flex gap-1.5 p-3 opacity-50">
        {[0, 1, 2, 3, 4].map((column) => (
          <span
            key={column}
            className="relative flex-1 rounded-sm bg-card/60 ring-1 ring-border/60"
          >
            <span
              className="absolute inset-x-1 rounded-xs bg-foreground/15"
              style={{ top: `${14 + column * 11}%`, height: "22%" }}
            />
          </span>
        ))}
      </div>
      <div
        className={cn(
          "relative flex w-3/5 flex-col gap-2 rounded-lg bg-popover p-3 shadow-md ring-1 ring-border fade-in-0 zoom-in-95",
          enter
        )}
        style={delay(160)}
      >
        <span className="h-2 w-3/5 rounded-full bg-foreground/40" />
        {[54, 40].map((width) => (
          <span key={width} className="flex items-center gap-2">
            <span className="h-1.5 w-6 rounded-full bg-foreground/10" />
            <span
              className="h-1.5 rounded-full bg-foreground/20"
              style={{ width: `${width}%` }}
            />
          </span>
        ))}
        <span className="mt-1 grid grid-cols-3 gap-1.5">
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              className={cn(
                "flex h-7 items-center justify-center rounded-md ring-1 fade-in-0 slide-in-from-bottom-1",
                index === 0
                  ? "bg-brand-muted text-brand-muted-foreground ring-brand/30"
                  : "bg-muted ring-border",
                enter
              )}
              style={delay(420 + index * 70)}
            >
              {index === 0 ? (
                <HugeiconsIcon
                  icon={Tick02Icon}
                  strokeWidth={2.5}
                  className="size-3"
                />
              ) : (
                <span className="h-1.5 w-1/2 rounded-full bg-foreground/15" />
              )}
            </span>
          ))}
        </span>
      </div>
    </Figure>
  )
}

/** The balance comes first, then the ledger threads the days under it. */
export function CustomerMoneyFigure() {
  const tiles = ["bg-destructive/70", "bg-foreground/30", "bg-brand"]

  return (
    <Figure className="p-4">
      <div className="flex h-full flex-col gap-3">
        <div className="grid grid-cols-3 gap-1.5">
          {tiles.map((dot, index) => (
            <span
              key={dot}
              className={cn(
                "flex flex-col gap-1.5 rounded-md bg-card p-2 ring-1 ring-border fade-in-0 slide-in-from-bottom-2",
                enter
              )}
              style={delay(120 + index * 70)}
            >
              <span className="flex items-center gap-1.5">
                <span className={cn("size-1.5 shrink-0 rounded-full", dot)} />
                <span className="h-1 w-8 rounded-full bg-foreground/15" />
              </span>
              <span className="h-2 w-3/4 rounded-full bg-foreground/40" />
            </span>
          ))}
        </div>
        <div className="relative flex flex-1 flex-col justify-around pl-4">
          <span
            className={cn(
              "absolute inset-y-1 left-1 w-px bg-border fade-in-0",
              enter
            )}
            style={delay(360)}
          />
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              className={cn(
                "relative flex items-center gap-2 fade-in-0 slide-in-from-left-2",
                enter
              )}
              style={delay(420 + index * 80)}
            >
              <span className="absolute -left-[15px] size-2 rounded-full bg-card ring-2 ring-foreground/25" />
              <span
                className="h-1.5 rounded-full bg-foreground/20"
                style={{ width: `${48 - index * 10}%` }}
              />
              <span className="ml-auto h-1.5 w-10 rounded-full bg-foreground/30" />
            </span>
          ))}
        </div>
      </div>
    </Figure>
  )
}

const MIRROR_BARS = [
  { income: 52, expense: 24 },
  { income: 70, expense: 38 },
  { income: 44, expense: 30 },
  { income: 84, expense: 42 },
  { income: 62, expense: 20 },
]

const RIBBON = [
  { width: 42, tone: "bg-brand" },
  { width: 26, tone: "bg-brand/60" },
  { width: 18, tone: "bg-brand/35" },
  { width: 14, tone: "bg-brand/15" },
]

/** Income rises and expenses hang from the same line, categories below. */
export function MirroredReportsFigure() {
  return (
    <Figure className="p-4">
      <div className="flex h-full flex-col gap-3">
        <div className="flex flex-1 flex-col">
          <div className="flex flex-1 items-end gap-2">
            {MIRROR_BARS.map((bar, index) => (
              <span
                key={index}
                className={cn(
                  "flex-1 rounded-t-xs bg-foreground/70 fade-in-0 slide-in-from-bottom-3",
                  enter
                )}
                style={{ height: `${bar.income}%`, ...delay(120 + index * 60) }}
              />
            ))}
          </div>
          <span className="h-px bg-border" />
          <div className="flex h-2/5 items-start gap-2">
            {MIRROR_BARS.map((bar, index) => (
              <span
                key={index}
                className={cn(
                  "flex-1 rounded-b-xs bg-destructive/40 fade-in-0 slide-in-from-top-3",
                  enter
                )}
                style={{
                  height: `${bar.expense * 2}%`,
                  ...delay(200 + index * 60),
                }}
              />
            ))}
          </div>
        </div>
        <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
          {RIBBON.map((part, index) => (
            <span
              key={part.width}
              className={cn(
                "h-full fade-in-0 slide-in-from-left-3",
                part.tone,
                enter
              )}
              style={{ width: `${part.width}%`, ...delay(520 + index * 70) }}
            />
          ))}
        </div>
      </div>
    </Figure>
  )
}

/** Both providers on the sign-in card, and one of them linking up. */
export function SocialSignInFigure() {
  const providers = [
    { key: "google", Icon: GoogleIcon, linked: true },
    { key: "github", Icon: GitHubIcon, linked: false },
  ]

  return (
    <Figure className="grid place-items-center p-4">
      <div
        className={cn(
          "flex w-3/5 flex-col gap-2 rounded-lg bg-card p-3 shadow-sm ring-1 ring-border fade-in-0 zoom-in-95",
          enter
        )}
        style={delay(120)}
      >
        <span className="mb-1 h-2 w-1/2 rounded-full bg-foreground/35" />
        {providers.map(({ key, Icon, linked }, index) => (
          <span
            key={key}
            className={cn(
              "flex h-7 items-center gap-2 rounded-md px-2 ring-1 ring-border fade-in-0 slide-in-from-bottom-1",
              enter
            )}
            style={delay(280 + index * 90)}
          >
            <Icon className="size-3.5 shrink-0" />
            <span className="h-1.5 w-1/2 rounded-full bg-foreground/20" />
            {linked ? (
              <span
                className={cn(
                  "ml-auto flex size-4 items-center justify-center rounded-full bg-brand text-brand-foreground fade-in-0 zoom-in-90",
                  enter
                )}
                style={delay(640)}
              >
                <HugeiconsIcon
                  icon={Tick02Icon}
                  strokeWidth={3}
                  className="size-2.5"
                />
              </span>
            ) : null}
          </span>
        ))}
      </div>
    </Figure>
  )
}
