"use client"

import { format } from "date-fns"

import {
  ALL_DAY_ROW_HEIGHT,
  formatTimeRange,
  formatWaitingWait,
  isEventWaiting,
} from "@/lib/calendar"
import {
  laneTop,
  TIMELINE_LANE_HEIGHT,
  type LaidOutTimelineEvent,
} from "@/lib/dashboard/timeline"
import { cn } from "@/lib/utils"
import {
  CalendarEventChrome,
  type CalendarEventChromeProps,
} from "@/components/protected/calendar/calendar-event-chrome"

/** Widths below these leave no room for the label without clipping it. */
const SHOW_TIME_WIDTH = 76
const SHOW_RANGE_WIDTH = 150
const SHOW_CUSTOMER_WIDTH = 132
const SHOW_AVATAR_WIDTH = 190

type DashboardTimelineBlockProps = Omit<
  CalendarEventChromeProps,
  "children" | "triggerClassName" | "triggerStyle" | "popoverSide"
> & {
  layout: LaidOutTimelineEvent
  now: Date
}

export function DashboardTimelineBlock({
  layout,
  now,
  event,
  waitingEnabled,
  ...chromeProps
}: DashboardTimelineBlockProps) {
  const { width } = layout
  const waiting = waitingEnabled && isEventWaiting(event)
  const past = event.end <= now
  const live = event.start <= now && event.end > now
  const showTime = width >= SHOW_TIME_WIDTH
  const showCustomer = Boolean(event.customer) && width >= SHOW_CUSTOMER_WIDTH
  const timeLabel =
    width >= SHOW_RANGE_WIDTH
      ? formatTimeRange(event.start, event.end, event.allDay)
      : format(event.start, "HH:mm")
  const showAvatar = Boolean(event.customer) && width >= SHOW_AVATAR_WIDTH
  const initial = event.customer?.trim().charAt(0).toLocaleUpperCase("pt-BR")

  return (
    <CalendarEventChrome
      event={event}
      waitingEnabled={waitingEnabled}
      popoverSide="bottom"
      triggerClassName={cn(
        "pointer-events-auto absolute isolate cursor-pointer overflow-hidden rounded-2xl text-left outline-none",
        "bg-(--event-bg) text-(--event-fg)",
        "shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--event-accent)_22%,transparent),0_1px_2px_-1px_oklch(0_0_0/0.12)]",
        "transition-[opacity,filter,translate] duration-150 ease-out",
        "hover:-translate-y-px hover:brightness-[0.97] focus-visible:ring-2 focus-visible:ring-ring/50",
        "motion-reduce:transition-[opacity,filter] motion-reduce:hover:translate-y-0",
        past && "opacity-55 hover:opacity-100 focus-visible:opacity-100",
        waiting &&
          "shadow-[inset_0_0_0_1px_var(--calendar-waiting)] ring-calendar-waiting/20"
      )}
      triggerStyle={{
        left: layout.left + 3,
        width: layout.width - 6,
        top: laneTop(layout.lane),
        height: TIMELINE_LANE_HEIGHT,
      }}
      {...chromeProps}
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-0 left-0 w-1 rounded-l-2xl",
          waiting ? "bg-calendar-waiting" : "bg-(--event-accent)"
        )}
      />
      <span className="flex h-full min-w-0 items-center gap-2.5 pr-3 pl-4">
        {showAvatar ? (
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-(--event-accent)/15 font-heading text-xs font-semibold text-(--event-accent)"
          >
            {initial}
          </span>
        ) : null}
        <span className="flex min-w-0 flex-1 flex-col justify-center gap-1">
          {showTime ? (
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate font-mono text-[11px] leading-none tracking-tight tabular-nums opacity-70">
                {timeLabel}
              </span>
              {live && !waiting ? (
                <span
                  aria-hidden
                  className="size-1.5 shrink-0 rounded-full bg-calendar-now"
                />
              ) : null}
            </span>
          ) : null}
          <span className="truncate text-[15px] leading-tight font-medium tracking-tight">
            {event.title}
          </span>
          {showCustomer ? (
            <span className="truncate text-xs leading-tight opacity-65">
              {event.customer}
            </span>
          ) : null}
        </span>
      </span>
      {waiting && width >= SHOW_RANGE_WIDTH ? (
        <span className="absolute top-2 right-2 rounded-md bg-calendar-waiting/15 px-1.5 py-0.5 text-[10px] leading-none font-medium text-calendar-waiting tabular-nums">
          {event.waitingAt ? formatWaitingWait(event.waitingAt, now) : "Espera"}
        </span>
      ) : waiting ? (
        <span
          aria-hidden
          className="absolute top-2 right-2 size-1.5 rounded-full bg-calendar-waiting"
        />
      ) : null}
    </CalendarEventChrome>
  )
}

type DashboardTimelineAllDayBlockProps = Omit<
  CalendarEventChromeProps,
  "children" | "triggerClassName" | "triggerStyle" | "popoverSide"
> & {
  left: number
  width: number
  top: number
}

/**
 * A multi-day banner can be thousands of pixels wide, so the label sticks to
 * the viewport edge instead of sitting at a start the reader has scrolled past.
 */
export function DashboardTimelineAllDayBlock({
  left,
  width,
  top,
  event,
  ...chromeProps
}: DashboardTimelineAllDayBlockProps) {
  return (
    <CalendarEventChrome
      event={event}
      popoverSide="bottom"
      triggerClassName={cn(
        "absolute flex cursor-pointer items-center rounded-md text-left outline-none",
        "bg-(--event-bg) text-(--event-fg)",
        "transition-[filter] duration-150 ease-out",
        "hover:brightness-[0.97] focus-visible:ring-2 focus-visible:ring-ring/50"
      )}
      triggerStyle={{ left, width, top, height: ALL_DAY_ROW_HEIGHT }}
      {...chromeProps}
    >
      <span className="sticky left-0 flex max-w-full items-center gap-1.5 overflow-hidden px-2">
        <span
          aria-hidden
          className="size-1 shrink-0 rounded-full bg-(--event-accent)"
        />
        <span className="truncate text-[11px] leading-none font-medium">
          {event.title}
        </span>
      </span>
    </CalendarEventChrome>
  )
}
