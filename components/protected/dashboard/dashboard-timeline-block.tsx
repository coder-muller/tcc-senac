"use client"

import Link from "next/link"
import { format } from "date-fns"
import {
  ALL_DAY_ROW_HEIGHT,
  formatSessionPosition,
  formatTimeRange,
  formatWaitingWait,
  getEventPaymentState,
  isEventWaiting,
} from "@/lib/calendar"
import {
  laneTop,
  TIMELINE_LANE_HEIGHT,
  type LaidOutTimelineEvent,
} from "@/lib/dashboard/timeline"
import { cn } from "@/lib/utils"
import { Spinner } from "@/components/ui/spinner"
import {
  CalendarEventChrome,
  type CalendarEventChromeProps,
} from "@/components/protected/calendar/calendar-event-chrome"
import {
  unconfirmedFenceClassName,
  useEventUnconfirmed,
} from "@/components/protected/calendar/use-event-unconfirmed"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowUpRightIcon, UserIcon } from "@hugeicons/core-free-icons"

/**
 * The expanded card. Width and height are animated rather than a transform:
 * scaling would distort the very text the expansion exists to make readable,
 * and the block is absolutely positioned, so growing it reflows nothing but
 * itself.
 */
const EXPANDED_WIDTH = 288
/** Padding, the time row and the title; the rest is added only when present. */
const EXPANDED_BASE_HEIGHT = 84
const CUSTOMER_ROW_HEIGHT = 26
const DESCRIPTION_ROW_HEIGHT = 38
const BADGE_ROW_HEIGHT = 30
const WAITING_ROW_HEIGHT = 40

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
  expanded: boolean
  onToggle: () => void
}

export function DashboardTimelineBlock({
  layout,
  now,
  expanded,
  onToggle,
  event,
  waitingEnabled,
  confirmationsEnabled,
  canUpdate,
  isTogglingWaiting,
  onToggleWaiting,
  ...chromeProps
}: DashboardTimelineBlockProps) {
  const { width } = layout
  const waiting = waitingEnabled && isEventWaiting(event)
  const unconfirmed = useEventUnconfirmed(event, confirmationsEnabled)
  const past = event.end <= now
  const live = event.start <= now && event.end > now
  const paymentState = getEventPaymentState(event)
  const installments = event.installments
  const showTime = width >= SHOW_TIME_WIDTH
  const showCustomer = Boolean(event.customer) && width >= SHOW_CUSTOMER_WIDTH
  const timeLabel =
    width >= SHOW_RANGE_WIDTH
      ? formatTimeRange(event.start, event.end, event.allDay)
      : format(event.start, "HH:mm")
  const showAvatar = Boolean(event.customer) && width >= SHOW_AVATAR_WIDTH
  const initial = event.customer?.trim().charAt(0).toLocaleUpperCase("pt-BR")
  const fullRange = formatTimeRange(event.start, event.end, event.allDay)
  // A session is one installment by construction; its place in the package
  // says more than "0/1 pagas".
  const paymentLabel = event.series
    ? `${formatSessionPosition(event.series.number, event.series.total)} · ${paymentState === "paid" ? "Paga" : "Em aberto"}`
    : installments
      ? `${installments.paid}/${installments.total} pagas`
      : paymentState === "paid"
        ? "Pago"
        : null

  /**
   * Most events are named after the customer, so repeating the name would just
   * print it twice. The row still earns its place when it can link through to
   * the customer - it only drops the redundant name and offers the trip.
   */
  const customerNameDiffers = Boolean(
    event.customer && event.customer !== event.title
  )
  const customerLabel = customerNameDiffers ? event.customer : "Ver cliente"
  const showCustomerRow = customerNameDiffers || Boolean(event.customerId)
  const showBadges = Boolean(paymentLabel) || waiting
  const showWaitingButton = waitingEnabled && canUpdate
  const expandedHeight =
    EXPANDED_BASE_HEIGHT +
    (showCustomerRow ? CUSTOMER_ROW_HEIGHT : 0) +
    (event.description ? DESCRIPTION_ROW_HEIGHT : 0) +
    (showBadges ? BADGE_ROW_HEIGHT : 0) +
    (showWaitingButton ? WAITING_ROW_HEIGHT : 0)

  /** Controls inside the open card act on their own; the card must not toggle. */
  function stopToggle(clickEvent: React.MouseEvent) {
    clickEvent.stopPropagation()
  }

  /** Each row trails the one above it, so the card unpacks rather than blinks. */
  function revealed(delay: string) {
    return cn(
      "transition-[opacity,translate] duration-150 ease-out-strong",
      expanded
        ? "translate-y-0 opacity-100"
        : "pointer-events-none translate-y-1 opacity-0",
      expanded && delay,
      "motion-reduce:translate-y-0 motion-reduce:transition-[opacity]"
    )
  }

  return (
    <CalendarEventChrome
      event={event}
      waitingEnabled={waitingEnabled}
      confirmationsEnabled={confirmationsEnabled}
      canUpdate={canUpdate}
      isTogglingWaiting={isTogglingWaiting}
      onToggleWaiting={onToggleWaiting}
      disclosure="inline"
      expanded={expanded}
      onToggle={onToggle}
      triggerClassName={cn(
        "pointer-events-auto absolute isolate cursor-pointer overflow-hidden rounded-2xl text-left outline-none",
        "bg-(--event-bg) text-(--event-fg)",
        "transition-[width,height,box-shadow,opacity,filter,translate] duration-200 ease-out-strong",
        "focus-visible:ring-2 focus-visible:ring-ring/50",
        expanded
          ? "z-30 shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--event-accent)_34%,transparent),0_12px_28px_-12px_oklch(0_0_0/0.28)]"
          : cn(
              "shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--event-accent)_22%,transparent),0_1px_2px_-1px_oklch(0_0_0/0.12)]",
              "[@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-px",
              "[@media(hover:hover)_and_(pointer:fine)]:hover:brightness-[0.97]"
            ),
        "motion-reduce:transition-[opacity,filter]",
        past && !expanded && "opacity-55 hover:opacity-100",
        waiting &&
          !expanded &&
          "shadow-[inset_0_0_0_1px_var(--calendar-waiting)] ring-calendar-waiting/20",
        unconfirmed && !waiting && unconfirmedFenceClassName
      )}
      triggerStyle={{
        left: layout.left + 3,
        width: expanded
          ? Math.max(layout.width - 6, EXPANDED_WIDTH)
          : layout.width - 6,
        top: laneTop(layout.lane),
        height: expanded ? expandedHeight : TIMELINE_LANE_HEIGHT,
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

      {/* Collapsed face: leaves quickly so it is gone before the card is wide
          enough for the full name to land where the clipped one was. */}
      <span
        aria-hidden={expanded}
        className={cn(
          "absolute inset-0 flex items-center gap-2.5 pr-3 pl-4",
          "transition-opacity duration-100 ease-out-strong",
          expanded ? "pointer-events-none opacity-0" : "opacity-100"
        )}
      >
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

      {/* Expanded face: nothing truncates here, which is the whole point. */}
      <span
        aria-hidden={!expanded}
        className={cn(
          "absolute inset-0 flex flex-col justify-center gap-2 pr-4 pl-5",
          expanded ? "" : "pointer-events-none"
        )}
      >
        <span
          className={cn("flex items-center gap-2", revealed("delay-[60ms]"))}
        >
          <span className="font-mono text-[11px] leading-none tracking-tight tabular-nums opacity-70">
            {fullRange}
          </span>
          {live && !waiting ? (
            <span
              aria-hidden
              className="size-1.5 shrink-0 rounded-full bg-calendar-now"
            />
          ) : null}
        </span>

        <span
          className={cn(
            "text-[15px] leading-snug font-medium tracking-tight text-pretty",
            revealed("delay-[100ms]")
          )}
        >
          {event.title}
        </span>

        {showCustomerRow ? (
          <span className={cn("flex min-w-0", revealed("delay-[130ms]"))}>
            {event.customerId ? (
              <Link
                href={`/customers/${event.customerId}/agenda`}
                onClick={stopToggle}
                className="flex min-w-0 items-center gap-1.5 rounded-sm text-xs leading-snug underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <HugeiconsIcon
                  icon={UserIcon}
                  strokeWidth={2}
                  className="size-3 shrink-0 opacity-65"
                />
                <span className="truncate">{customerLabel}</span>
                <HugeiconsIcon
                  icon={ArrowUpRightIcon}
                  strokeWidth={2}
                  className="size-3 shrink-0 opacity-65"
                />
              </Link>
            ) : (
              <span className="flex min-w-0 items-center gap-1.5 text-xs leading-snug opacity-65">
                <HugeiconsIcon
                  icon={UserIcon}
                  strokeWidth={2}
                  className="size-3 shrink-0"
                />
                <span className="truncate">{customerLabel}</span>
              </span>
            )}
          </span>
        ) : null}

        {event.description ? (
          <span
            className={cn(
              "line-clamp-2 text-xs leading-snug text-pretty opacity-65",
              revealed("delay-[160ms]")
            )}
          >
            {event.description}
          </span>
        ) : null}

        {showBadges ? (
          <span
            className={cn(
              "flex items-center gap-2 text-[11px] leading-none font-medium",
              revealed("delay-[190ms]")
            )}
          >
            {waiting ? (
              <span className="rounded-md bg-calendar-waiting/15 px-1.5 py-1 text-calendar-waiting tabular-nums">
                {event.waitingAt
                  ? formatWaitingWait(event.waitingAt, now)
                  : "Espera"}
              </span>
            ) : null}
            {paymentLabel ? (
              <span className="rounded-md bg-(--event-accent)/15 px-1.5 py-1 tabular-nums">
                {paymentLabel}
              </span>
            ) : null}
          </span>
        ) : null}

        {showWaitingButton ? (
          <span className={cn("flex", revealed("delay-[220ms]"))}>
            <button
              type="button"
              disabled={isTogglingWaiting}
              aria-pressed={waiting}
              onClick={(clickEvent) => {
                stopToggle(clickEvent)
                void onToggleWaiting(event, !waiting)
              }}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium",
                "transition-[background-color,color] duration-150 ease-out-strong",
                "outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                "disabled:pointer-events-none disabled:opacity-60",
                "motion-reduce:transition-none",
                waiting
                  ? "bg-calendar-waiting/15 text-calendar-waiting hover:bg-calendar-waiting/25"
                  : "bg-(--event-accent)/12 hover:bg-(--event-accent)/20"
              )}
            >
              {isTogglingWaiting ? <Spinner className="size-3" /> : null}
              {waiting ? "Atendido" : "Aguardando"}
            </button>
          </span>
        ) : null}
      </span>

      {!expanded && waiting ? (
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
  confirmationsEnabled,
  ...chromeProps
}: DashboardTimelineAllDayBlockProps) {
  const unconfirmed = useEventUnconfirmed(event, confirmationsEnabled)

  return (
    <CalendarEventChrome
      event={event}
      confirmationsEnabled={confirmationsEnabled}
      popoverSide="bottom"
      triggerClassName={cn(
        "absolute flex cursor-pointer items-center rounded-md text-left outline-none",
        "bg-(--event-bg) text-(--event-fg)",
        "transition-[filter] duration-150 ease-out",
        "hover:brightness-[0.97] focus-visible:ring-2 focus-visible:ring-ring/50",
        unconfirmed && unconfirmedFenceClassName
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
