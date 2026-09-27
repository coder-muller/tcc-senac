import type { EventTone } from "@/lib/calendar/types"
import { cn } from "@/lib/utils"

/**
 * The landing never screenshots the app: a capture goes stale the moment a
 * screen moves. Every figure is a small mock built from the same tokens the
 * real chrome uses, so it ages with the theme instead of against it. These
 * are the pieces the figures share.
 *
 * Every mock is decoration for the paragraph beside it, so the whole surface
 * hides from assistive tech and the copy carries the meaning on its own.
 */
export function MockSurface({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      aria-hidden
      className={cn(
        "relative isolate overflow-hidden rounded-2xl border bg-card text-card-foreground",
        "shadow-[0_1px_2px_-1px_oklch(0_0_0/0.1),0_16px_40px_-24px_oklch(0_0_0/0.25)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

/** Same fence the calendar draws while a confirmation is still owed. */
export const mockFenceClassName =
  "outline-1 outline-dashed outline-offset-[-1px] outline-(--event-accent)/45"

type MockEventProps = React.ComponentProps<"div"> & {
  tone: EventTone
  title: string
  time?: string
  unconfirmed?: boolean
  waiting?: boolean
  /** Below this the block only has room for its title. */
  compact?: boolean
}

/**
 * An event block exactly as the time grid paints it: tinted surface, accent
 * rule on the left, title and hour range.
 */
export function MockEvent({
  tone,
  title,
  time,
  unconfirmed = false,
  waiting = false,
  compact = false,
  className,
  ...props
}: MockEventProps) {
  return (
    <div
      data-event-tone={tone}
      className={cn(
        "relative isolate overflow-hidden rounded-md bg-(--event-bg) text-left text-(--event-fg)",
        unconfirmed && !waiting && mockFenceClassName,
        waiting && "shadow-[inset_0_0_0_1px_var(--calendar-waiting)]",
        className
      )}
      {...props}
    >
      <span
        className={cn(
          "absolute inset-y-0 left-0 w-0.5 rounded-l-md",
          waiting ? "bg-calendar-waiting" : "bg-(--event-accent)"
        )}
      />
      {waiting ? (
        <span className="absolute top-1 right-1 size-1.5 rounded-full bg-calendar-waiting" />
      ) : null}
      <span
        className={cn(
          "flex h-full min-w-0 flex-col overflow-hidden pr-1.5 pl-2",
          compact ? "justify-center" : "justify-start gap-0.5 pt-1"
        )}
      >
        <span
          className={cn(
            "truncate font-medium",
            compact ? "text-[10px] leading-none" : "text-xs leading-tight"
          )}
        >
          {title}
        </span>
        {time && !compact ? (
          <span className="truncate text-[10px] leading-tight opacity-70">
            {time}
          </span>
        ) : null}
      </span>
    </div>
  )
}

export function MockAvatar({
  name,
  tone,
  className,
}: {
  name: string
  tone?: EventTone
  className?: string
}) {
  const initial = name.trim().charAt(0).toLocaleUpperCase("pt-BR")

  return (
    <span
      data-event-tone={tone}
      className={cn(
        "flex size-7 shrink-0 items-center justify-center rounded-full font-heading text-xs font-semibold",
        tone
          ? "bg-(--event-accent)/15 text-(--event-accent)"
          : "bg-muted text-muted-foreground ring-1 ring-border",
        className
      )}
    >
      {initial}
    </span>
  )
}

type MockButtonProps = React.ComponentProps<"span"> & {
  variant?: "default" | "outline" | "ghost"
  size?: "sm" | "xs"
}

/** Looks like the app's button, is not one: nothing in a mock is pressable. */
export function MockButton({
  variant = "default",
  size = "sm",
  className,
  children,
  ...props
}: MockButtonProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-1 rounded-md border border-transparent font-medium whitespace-nowrap select-none",
        size === "sm" ? "h-7 px-2.5 text-xs" : "h-6 px-2 text-[11px]",
        variant === "default" && "bg-primary text-primary-foreground",
        variant === "outline" &&
          "border-border bg-background text-foreground shadow-xs dark:border-input dark:bg-input/30",
        variant === "ghost" && "text-foreground",
        "[&_svg]:size-3.5 [&_svg]:shrink-0",
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
}

/** The little uppercase weekday over a date, as the week header sets it. */
export function MockWeekday({
  label,
  day,
  today = false,
  className,
}: {
  label: string
  day: number
  today?: boolean
  className?: string
}) {
  return (
    <span
      className={cn(
        "flex flex-col items-center justify-center gap-0.5",
        className
      )}
    >
      <span className="text-[9px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
        {label}
      </span>
      <span
        className={cn(
          "flex size-6 items-center justify-center text-xs font-medium tabular-nums",
          today && "rounded-full bg-foreground text-background"
        )}
      >
        {day}
      </span>
    </span>
  )
}

export function MockKbd({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-sm bg-muted px-1 font-sans text-[10px] font-medium text-muted-foreground">
      {children}
    </span>
  )
}
