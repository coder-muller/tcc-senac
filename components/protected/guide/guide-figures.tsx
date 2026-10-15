"use client"

import { cn } from "@/lib/utils"
import { LogoIcon } from "@/components/ui/logo-icon"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  SidebarLeftIcon,
  SearchIcon,
  Cash01Icon,
} from "@hugeicons/core-free-icons"

/**
 * The guide never screenshots the app: a capture goes stale the moment a
 * screen moves. Each step gets a mini mock built from the same tokens the
 * real chrome uses, so it ages with the theme instead of against it.
 */
export function Figure({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "relative isolate aspect-16/9 w-full overflow-hidden rounded-lg border bg-muted/50",
        className
      )}
    >
      {children}
    </div>
  )
}

/**
 * Parts enter one after the other, and `both` holds them out of sight until
 * their delay lands. Reduced motion skips straight to the finished drawing.
 */
export const enter =
  "animate-in fill-mode-both duration-500 ease-out-strong motion-reduce:animate-none"

export function delay(ms: number) {
  return { animationDelay: `${ms}ms` }
}

/** The mark on a month grid: what the product is, before any feature talk. */
export function WelcomeFigure() {
  return (
    <Figure>
      <div className="absolute inset-0 grid grid-cols-7 grid-rows-4 gap-1 p-4">
        {Array.from({ length: 28 }).map((_, index) => (
          <span
            key={index}
            className={cn("rounded-xs bg-foreground/6 fade-in-0", enter)}
            style={delay(index * 14)}
          />
        ))}
      </div>
      <div className="absolute inset-0 grid place-items-center">
        <span
          className={cn(
            "flex size-14 items-center justify-center rounded-2xl bg-card shadow-sm ring-1 ring-border fade-in-0 zoom-in-95",
            enter
          )}
          style={delay(220)}
        >
          <LogoIcon className="size-7" />
        </span>
      </div>
    </Figure>
  )
}

/**
 * The panel arrives from the left, which is the whole point of the step. Its
 * insides follow the real chrome: organization on top, the search trigger
 * right under it, the nav below, and the user menu behind a footer rule. The
 * page header only ever carries the trigger and the breadcrumb.
 */
export function SidebarFigure() {
  return (
    <Figure>
      <div className="absolute inset-0 flex">
        <div
          className={cn(
            "flex w-[42%] flex-col border-r bg-card fade-in-0 slide-in-from-left-6",
            enter
          )}
          style={delay(140)}
        >
          <div className="flex items-center gap-2 p-2.5">
            <span className="size-4 shrink-0 rounded-md bg-foreground/20" />
            <span className="h-1.5 w-12 rounded-full bg-foreground/25" />
          </div>

          <div className="flex flex-1 flex-col gap-2 px-2">
            <span
              className={cn(
                "flex h-5 items-center gap-2 rounded-md bg-muted px-2 fade-in-0",
                enter
              )}
              style={delay(300)}
            >
              <HugeiconsIcon
                icon={SearchIcon}
                strokeWidth={2}
                className="size-2.5 shrink-0 text-muted-foreground"
              />
              <span className="h-1 w-10 rounded-full bg-foreground/15" />
            </span>

            <div className="flex flex-col gap-1">
              {[0, 1, 2, 3, 4].map((index) => (
                <span
                  key={index}
                  className={cn(
                    "flex h-5 items-center gap-2 rounded-md px-2 fade-in-0 slide-in-from-left-2",
                    index === 0 ? "bg-accent" : "bg-transparent",
                    enter
                  )}
                  style={delay(380 + index * 50)}
                >
                  <span
                    className={cn(
                      "size-2 shrink-0 rounded-xs",
                      index === 0 ? "bg-foreground/70" : "bg-foreground/20"
                    )}
                  />
                  <span
                    className={cn(
                      "h-1.5 flex-1 rounded-full",
                      index === 0 ? "bg-foreground/40" : "bg-foreground/15"
                    )}
                  />
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 border-t p-2">
            <span className="size-3.5 shrink-0 rounded-full bg-muted" />
            <span className="h-1.5 w-10 rounded-full bg-foreground/15" />
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-3 p-3">
          <div className="flex items-center gap-2">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-card ring-1 ring-border">
              <HugeiconsIcon
                icon={SidebarLeftIcon}
                strokeWidth={2}
                className="size-3 text-muted-foreground"
              />
            </span>
            <span className="h-1.5 w-14 rounded-full bg-foreground/15" />
          </div>
          <div className="flex flex-1 flex-col gap-2">
            {[0, 1, 2].map((index) => (
              <span
                key={index}
                className={cn(
                  "h-6 rounded-md bg-card ring-1 ring-border fade-in-0 slide-in-from-bottom-2",
                  enter
                )}
                style={delay(340 + index * 60)}
              />
            ))}
          </div>
        </div>
      </div>
    </Figure>
  )
}

/** A list of people, because that is all the customers page ever is. */
export function CustomersFigure() {
  return (
    <Figure className="grid place-items-center p-4">
      <div className="flex w-full flex-col gap-2">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className={cn(
              "flex items-center gap-3 rounded-md bg-card p-2.5 ring-1 ring-border fade-in-0 slide-in-from-bottom-2",
              enter
            )}
            style={delay(120 + index * 90)}
          >
            <span className="size-6 shrink-0 rounded-full bg-muted ring-1 ring-border" />
            <span className="flex flex-1 flex-col gap-1.5">
              <span
                className="block h-1.5 rounded-full bg-foreground/25"
                style={{ width: `${58 - index * 12}%` }}
              />
              <span
                className="block h-1.5 rounded-full bg-foreground/10"
                style={{ width: `${38 - index * 8}%` }}
              />
            </span>
            <span className="h-4 w-10 shrink-0 rounded-full bg-muted" />
          </div>
        ))}
      </div>
    </Figure>
  )
}

/**
 * A week already carrying a routine, with the new block landing on top. The
 * days are deliberately uneven: an even spread reads as a spreadsheet, and
 * nobody's week looks like one. One day runs full and overlaps itself, one
 * barely happens.
 */
type WeekBlock = {
  top: number
  height: number
  left?: number
  width?: number
  filled?: boolean
}

const WEEK_COLUMNS: WeekBlock[][] = [
  [{ top: 10, height: 14 }],
  [
    { top: 26, height: 22 },
    { top: 62, height: 10 },
  ],
  [
    { top: 14, height: 30, filled: true },
    { top: 56, height: 12 },
  ],
  [
    { top: 4, height: 12 },
    { top: 20, height: 24, width: 54 },
    { top: 26, height: 16, left: 58, width: 42 },
    { top: 52, height: 9 },
    { top: 66, height: 24 },
  ],
  [{ top: 34, height: 38 }],
]

export function EventFigure() {
  let order = 0

  return (
    <Figure className="p-3">
      <div className="flex h-full flex-col gap-2">
        <div className="flex items-center gap-1.5">
          {WEEK_COLUMNS.map((_, index) => (
            <span
              key={index}
              className={cn(
                "h-1.5 flex-1 rounded-full",
                index === 2 ? "bg-foreground/35" : "bg-foreground/10"
              )}
            />
          ))}
        </div>
        <div className="flex flex-1 gap-1.5">
          {WEEK_COLUMNS.map((blocks, column) => (
            <div
              key={column}
              className="relative flex-1 rounded-sm bg-card/60 p-1 ring-1 ring-border/60"
            >
              {blocks.map((block) => {
                // The new block waits for the routine to settle before it
                // lands, so the eye reads it as the one just marked.
                const step = block.filled ? 480 : 140 + order++ * 45

                return (
                  <span
                    key={`${block.top}-${block.left ?? 0}`}
                    className={cn(
                      "absolute rounded-xs fade-in-0 zoom-in-95",
                      block.filled ? "bg-foreground" : "bg-foreground/15",
                      enter
                    )}
                    style={{
                      top: `${block.top}%`,
                      height: `${block.height}%`,
                      left: `${block.left ?? 0}%`,
                      width: `${block.width ?? 100}%`,
                      ...delay(step),
                    }}
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </Figure>
  )
}

/** The menu opens beside the block, exactly where the real one opens. */
export function PaymentFigure() {
  return (
    <Figure className="p-4">
      <div className="flex h-full items-start gap-3">
        <div className="flex w-[38%] flex-col gap-1.5 rounded-md bg-foreground p-2 text-background">
          <span className="h-1.5 w-3/4 rounded-full bg-background/70" />
          <span className="h-1.5 w-1/2 rounded-full bg-background/40" />
          <span
            className={cn(
              "mt-1 inline-flex h-4 w-12 items-center justify-center rounded-full bg-background/20 fade-in-0 zoom-in-95",
              enter
            )}
            style={delay(520)}
          >
            <span className="h-1 w-6 rounded-full bg-background/70" />
          </span>
        </div>
        <div
          className={cn(
            "flex flex-1 flex-col gap-1 rounded-md bg-popover p-1.5 shadow-md ring-1 ring-border fade-in-0 zoom-in-95 slide-in-from-left-2",
            enter
          )}
          style={delay(220)}
        >
          <span className="flex items-center gap-2 rounded-sm bg-accent px-2 py-1.5">
            <HugeiconsIcon
              icon={Cash01Icon}
              strokeWidth={2}
              className="size-3 shrink-0 text-foreground"
            />
            <span className="h-1.5 flex-1 rounded-full bg-foreground/40" />
          </span>
          {[0, 1].map((index) => (
            <span key={index} className="flex items-center gap-2 px-2 py-1.5">
              <span className="size-3 shrink-0 rounded-xs bg-foreground/10" />
              <span
                className="h-1.5 rounded-full bg-foreground/10"
                style={{ width: `${60 - index * 14}%` }}
              />
            </span>
          ))}
        </div>
      </div>
    </Figure>
  )
}

/** Two pills and a ledger: the toggle is what the step is really about. */
export function ExpenseFigure() {
  return (
    <Figure className="p-4">
      <div className="flex h-full flex-col gap-2.5">
        <div className="flex items-center gap-1 self-start rounded-full bg-muted p-0.5 ring-1 ring-border">
          <span className="flex h-5 items-center rounded-full px-2.5">
            <span className="h-1.5 w-8 rounded-full bg-foreground/20" />
          </span>
          <span
            className={cn(
              "flex h-5 items-center rounded-full bg-card px-2.5 shadow-xs fade-in-0 zoom-in-95",
              enter
            )}
            style={delay(180)}
          >
            <span className="h-1.5 w-8 rounded-full bg-foreground/60" />
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              className={cn(
                "flex items-center gap-3 rounded-md bg-card px-2.5 py-2 ring-1 ring-border fade-in-0 slide-in-from-bottom-2",
                enter
              )}
              style={delay(300 + index * 80)}
            >
              <span className="size-2 shrink-0 rounded-full bg-destructive/60" />
              <span
                className="h-1.5 rounded-full bg-foreground/15"
                style={{ width: `${44 - index * 8}%` }}
              />
              <span className="ml-auto h-1.5 w-10 rounded-full bg-foreground/30" />
            </span>
          ))}
        </div>
      </div>
    </Figure>
  )
}

const BAR_HEIGHTS = [38, 62, 46, 78, 56, 90]

/** Bars grow from the baseline, which reads as a period filling up. */
export function ReportsFigure() {
  return (
    <Figure className="p-4">
      <div className="flex h-full flex-col gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-5 items-center gap-2 rounded-md bg-card px-2 ring-1 ring-border">
            <span className="size-2 rounded-xs bg-foreground/40" />
            <span className="h-1.5 w-12 rounded-full bg-foreground/20" />
          </span>
          <span className="h-1.5 w-8 rounded-full bg-foreground/10" />
        </div>
        <div className="flex flex-1 items-end gap-2 border-b border-border/80 pb-px">
          {BAR_HEIGHTS.map((height, index) => (
            <span
              key={height}
              className={cn(
                "flex-1 rounded-t-xs fade-in-0 slide-in-from-bottom-4",
                index === BAR_HEIGHTS.length - 1
                  ? "bg-foreground"
                  : "bg-foreground/15",
                enter
              )}
              style={{ height: `${height}%`, ...delay(160 + index * 70) }}
            />
          ))}
        </div>
      </div>
    </Figure>
  )
}

/** Everything the guide just showed, side by side, in one small frame. */
export function ReadyFigure() {
  return (
    <Figure>
      <div className="absolute inset-0 flex">
        <div
          className={cn(
            "flex w-[22%] flex-col gap-1.5 border-r bg-card p-2.5 fade-in-0 slide-in-from-left-3",
            enter
          )}
          style={delay(120)}
        >
          <span className="size-3.5 shrink-0 rounded-md bg-foreground/20" />
          {[0, 1, 2].map((index) => (
            <span key={index} className="h-1.5 rounded-full bg-foreground/10" />
          ))}
        </div>
        <div className="flex flex-1 flex-col gap-2 p-2.5">
          <span
            className={cn(
              "flex items-center gap-2 rounded-md bg-card p-1.5 ring-1 ring-border fade-in-0 slide-in-from-bottom-2",
              enter
            )}
            style={delay(220)}
          >
            <span className="size-4 shrink-0 rounded-full bg-muted" />
            <span className="h-1.5 w-1/2 rounded-full bg-foreground/20" />
          </span>
          <span
            className={cn(
              "flex flex-col gap-1 rounded-md bg-foreground p-1.5 fade-in-0 zoom-in-95",
              enter
            )}
            style={delay(320)}
          >
            <span className="h-1.5 w-2/3 rounded-full bg-background/70" />
            <span className="h-1.5 w-1/3 rounded-full bg-background/40" />
          </span>
          <div className="flex flex-1 items-end gap-1.5">
            {[44, 70, 52, 86].map((height, index) => (
              <span
                key={height}
                className={cn(
                  "flex-1 rounded-t-xs bg-foreground/15 fade-in-0 slide-in-from-bottom-4",
                  enter
                )}
                style={{ height: `${height}%`, ...delay(420 + index * 70) }}
              />
            ))}
          </div>
        </div>
      </div>
    </Figure>
  )
}
