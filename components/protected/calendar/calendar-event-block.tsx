"use client"

import {
  formatTimeRange,
  isEventWaiting,
  type CalendarEvent,
} from "@/lib/calendar"
import { cn } from "@/lib/utils"

import {
  CalendarEventChrome,
  type CalendarEventChromeProps,
} from "./calendar-event-chrome"
import {
  unconfirmedFenceClassName,
  useEventUnconfirmed,
} from "./use-event-unconfirmed"

type TimedLayout = {
  top: number
  height: number
  left: number
  width: number
  zIndex: number
}

type CalendarEventBlockProps = Omit<
  CalendarEventChromeProps,
  "children" | "triggerClassName" | "triggerStyle" | "popoverSide"
> & {
  event: CalendarEvent
  variant: "timed" | "all-day" | "month"
  layout?: TimedLayout
  className?: string
}

export function CalendarEventBlock({
  event,
  variant,
  layout,
  className,
  waitingEnabled,
  confirmationsEnabled,
  ...chromeProps
}: CalendarEventBlockProps) {
  const timeLabel = formatTimeRange(event.start, event.end, event.allDay)
  const height = layout?.height ?? 0
  const compact = variant === "timed" && height < 24
  const showTime = variant === "timed" && height >= 40
  const waiting = waitingEnabled && isEventWaiting(event)
  const unconfirmed = useEventUnconfirmed(event, confirmationsEnabled)

  const triggerClassName = cn(
    "relative isolate cursor-pointer overflow-hidden rounded-md text-left outline-none",
    "bg-(--event-bg) text-(--event-fg)",
    "transition-[filter] duration-150 ease-out",
    "hover:brightness-[0.97]",
    "focus-visible:ring-2 focus-visible:ring-ring/50",
    variant === "timed" && "absolute",
    variant === "all-day" && "h-[22px] min-w-0",
    variant === "month" && "h-5 w-full min-w-0",
    unconfirmed && !waiting && unconfirmedFenceClassName,
    className
  )
  const triggerStyle =
    variant === "timed" && layout
      ? {
          top: layout.top,
          height: layout.height,
          left: `calc(${layout.left * 100}% + 3px)`,
          width: `calc(${layout.width * 100}% - 5px)`,
          zIndex: layout.zIndex,
        }
      : undefined

  return (
    <CalendarEventChrome
      event={event}
      waitingEnabled={waitingEnabled}
      confirmationsEnabled={confirmationsEnabled}
      triggerClassName={triggerClassName}
      triggerStyle={triggerStyle}
      {...chromeProps}
    >
      <span className="absolute inset-y-0 left-0 w-0.5 rounded-l-md bg-(--event-accent)" />
      {waiting ? (
        <span
          aria-hidden
          className="absolute top-1 right-1 size-1.5 rounded-full bg-calendar-waiting"
        />
      ) : null}
      <span
        className={cn(
          "flex h-full min-w-0 flex-col overflow-hidden pr-1.5 pl-2",
          compact
            ? "justify-center"
            : variant === "timed"
              ? "justify-start gap-0.5 pt-1"
              : "justify-center"
        )}
      >
        <span
          className={cn(
            "truncate font-medium",
            compact
              ? "text-[10px] leading-none"
              : variant === "timed"
                ? "text-xs leading-tight"
                : "text-[11px] leading-none"
          )}
        >
          {event.title}
        </span>
        {showTime ? (
          <span className="truncate text-[10px] leading-tight opacity-70">
            {timeLabel}
          </span>
        ) : null}
      </span>
    </CalendarEventChrome>
  )
}
