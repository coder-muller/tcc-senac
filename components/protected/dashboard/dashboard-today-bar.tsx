"use client"

import { useMemo, type CSSProperties } from "react"
import { format } from "date-fns"

import {
  formatNowLabel,
  formatSessionPosition,
  formatTimeRange,
  formatWaitingWait,
  isEventWaiting,
  type CalendarEvent,
} from "@/lib/calendar"
import type { DayAgendaSections } from "@/lib/dashboard/agenda"
import {
  dayBarOffset,
  dayBarRange,
  formatSpan,
  layoutDayBar,
  pickDayFocus,
  type DayBarBlock,
  type DayFocus,
} from "@/lib/dashboard/day-bar"
import { cn } from "@/lib/utils"
import { CalendarEventChrome } from "@/components/protected/calendar/calendar-event-chrome"
import { useEventUnconfirmed } from "@/components/protected/calendar/use-event-unconfirmed"
import { Skeleton } from "@/components/ui/skeleton"

import type { EventRowHandlers } from "./dashboard-day-agenda"

/** The bar's thickness; overlapping events split it between them. */
const BAR_HEIGHT = 10
/** The tap target around the bar; split per lane like the bar itself. */
const HIT_HEIGHT = 32
const RISE_STAGGER_MS = 80

type DashboardTodayBarProps = {
  /** Today's timed events that still stand, sorted by start. */
  timed: CalendarEvent[]
  sections: DayAgendaSections
  today: Date
  now: Date
} & EventRowHandlers

function rise(step: number): CSSProperties {
  return { animationDelay: `${step * RISE_STAGGER_MS}ms` }
}

function eventName(event: CalendarEvent) {
  return event.customer ?? event.title
}

/** What the big line says, and the small ones around it. */
function describeFocus(focus: DayFocus, now: Date) {
  switch (focus.kind) {
    case "live":
      return {
        label: "Agora",
        hint: `termina em ${formatSpan(now, focus.event.end)}`,
        title: eventName(focus.event),
        event: focus.event,
        detail: null,
      }
    case "waiting":
      return {
        label: "Em espera",
        hint: focus.event.waitingAt
          ? formatWaitingWait(focus.event.waitingAt, now)
          : null,
        title: eventName(focus.event),
        event: focus.event,
        detail: null,
      }
    case "next":
      return {
        label: "A seguir",
        hint: `em ${formatSpan(now, focus.event.start)}`,
        title: eventName(focus.event),
        event: focus.event,
        detail: null,
      }
    case "done":
      return {
        label: "Hoje",
        hint: null,
        title: "Dia encerrado",
        event: null,
        detail:
          focus.count === 1
            ? "1 evento concluído."
            : `${focus.count} eventos concluídos.`,
      }
    case "empty":
      return {
        label: "Hoje",
        hint: null,
        title: "Dia livre",
        event: null,
        detail: "Nada marcado com horário para hoje.",
      }
  }
}

function DayBarSegment({
  block,
  now,
  handlers,
}: {
  block: DayBarBlock
  now: Date
  handlers: EventRowHandlers
}) {
  const { event, left, width, lane, lanes } = block
  const unconfirmed = useEventUnconfirmed(event, handlers.confirmationsEnabled)
  const waiting = handlers.waitingEnabled && isEventWaiting(event)
  const live = event.start <= now && event.end > now
  const past = event.end <= now
  const thickness = BAR_HEIGHT / lanes
  const band = HIT_HEIGHT / lanes
  /** Where this lane's stripe sits inside its own band of the hit area. */
  const stripeOffset =
    (HIT_HEIGHT - BAR_HEIGHT) / 2 + lane * thickness - lane * band

  return (
    <CalendarEventChrome
      event={event}
      canUpdate={handlers.canUpdate}
      canDelete={handlers.canDelete}
      waitingEnabled={handlers.waitingEnabled}
      confirmationsEnabled={handlers.confirmationsEnabled}
      isDeleting={handlers.deletingEventId === event.id}
      isCanceling={handlers.cancelingEventId === event.id}
      isTogglingWaiting={handlers.waitingEventId === event.id}
      isTogglingConfirmed={handlers.confirmingEventId === event.id}
      isRemovingPayment={handlers.removingPaymentEventId === event.id}
      isRemovingInstallments={handlers.removingInstallmentsEventId === event.id}
      isDeletingSeries={handlers.deletingSeriesId === event.id}
      // Each lane owns its slice of the hit area, so overlapping events
      // never cover one another's clicks.
      triggerStyle={{
        left: `${left}%`,
        width: `${width}%`,
        top: `calc(50% - ${HIT_HEIGHT / 2}px + ${lane * band}px)`,
        height: `${band}px`,
      }}
      triggerClassName={cn(
        "group/segment absolute min-w-3 cursor-pointer rounded-md outline-none",
        "focus-visible:ring-2 focus-visible:ring-ring/50"
      )}
      onEdit={handlers.onEdit}
      onDelete={handlers.onDelete}
      onCancel={handlers.onCancel}
      onToggleWaiting={handlers.onToggleWaiting}
      onToggleConfirmed={handlers.onToggleConfirmed}
      onAddPayment={handlers.onAddPayment}
      onRemovePayment={handlers.onRemovePayment}
      onRemoveInstallments={handlers.onRemoveInstallments}
      onDeleteSeries={handlers.onDeleteSeries}
    >
      {/* A hollow segment is one still waiting on the customer's answer. */}
      <span
        aria-hidden
        style={{
          top: `${stripeOffset}px`,
          height: `${thickness - (lanes > 1 ? 1 : 0)}px`,
        }}
        className={cn(
          "absolute inset-x-px rounded-full",
          "transition-[scale,opacity] duration-150 ease-out group-hover/segment:scale-y-150",
          waiting ? "bg-calendar-waiting" : "bg-(--event-accent)",
          unconfirmed &&
            !waiting &&
            "bg-transparent shadow-[inset_0_0_0_1.5px_var(--event-accent)]",
          past && !live && "opacity-35 group-hover/segment:opacity-70"
        )}
      />
    </CalendarEventChrome>
  )
}

export function DashboardTodayBar({
  timed,
  sections,
  today,
  now,
  ...handlers
}: DashboardTodayBarProps) {
  const range = useMemo(() => dayBarRange(timed, today), [timed, today])
  const blocks = useMemo(
    () => (range ? layoutDayBar(timed, today, range) : []),
    [range, timed, today]
  )
  const focus = pickDayFocus(sections)
  const copy = describeFocus(focus, now)
  const doneCount = timed.filter((event) => event.end <= now).length
  const nowOffset = range ? dayBarOffset(now, range) : null
  const showMarker = nowOffset !== null && nowOffset >= 0 && nowOffset <= 100
  const elapsed = Math.min(100, Math.max(0, nowOffset ?? 0))
  /** Replays the entrance only when the subject of the line changes. */
  const focusKey = copy.event ? `${focus.kind}:${copy.event.id}` : focus.kind

  return (
    // The now marker rides a full-width layer moved with translate, which
    // would otherwise widen the page; clip it to the card sideways only.
    <section
      aria-label="Hoje"
      className="flex flex-col gap-8 overflow-x-clip rounded-2xl border bg-card p-5 shadow-xs sm:p-7"
    >
      <div key={focusKey} className="flex min-w-0 flex-col gap-2">
        <div
          style={rise(0)}
          className="flex animate-rise items-center justify-between gap-3 text-sm motion-reduce:animate-quiet-fade"
        >
          <p className="flex min-w-0 items-center gap-2">
            {focus.kind === "live" || focus.kind === "waiting" ? (
              <span
                aria-hidden
                className={cn(
                  "size-1.5 shrink-0 rounded-full",
                  focus.kind === "live"
                    ? "bg-calendar-now"
                    : "bg-calendar-waiting"
                )}
              />
            ) : null}
            <span className="font-medium">{copy.label}</span>
            {copy.hint ? (
              <span className="truncate text-muted-foreground tabular-nums">
                {copy.hint}
              </span>
            ) : null}
          </p>
          {timed.length > 0 ? (
            <p className="shrink-0 text-muted-foreground tabular-nums">
              {doneCount} de {timed.length}
              <span className="sr-only"> eventos concluídos</span>
            </p>
          ) : null}
        </div>

        <h2
          style={rise(1)}
          className="animate-rise truncate font-heading text-3xl font-semibold tracking-tight motion-reduce:animate-quiet-fade sm:text-4xl"
        >
          {copy.title}
        </h2>

        <div
          style={rise(2)}
          className="flex animate-rise flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground motion-reduce:animate-quiet-fade"
        >
          {copy.event ? (
            <>
              <span className="tabular-nums">
                {formatTimeRange(
                  copy.event.start,
                  copy.event.end,
                  copy.event.allDay
                )}
              </span>
              {copy.event.customer &&
              copy.event.customer !== copy.event.title ? (
                <span className="truncate">{copy.event.title}</span>
              ) : null}
              {copy.event.series ? (
                <span>
                  {formatSessionPosition(
                    copy.event.series.number,
                    copy.event.series.total
                  )}
                </span>
              ) : null}
            </>
          ) : (
            <span>{copy.detail}</span>
          )}
        </div>
      </div>

      {range ? (
        <div className="relative flex flex-col">
          <div className="h-5" />

          <div className="relative h-8 animate-bar-draw motion-reduce:animate-quiet-fade">
            <span
              aria-hidden
              className="absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 rounded-full bg-muted"
            />
            {/* The stretch of the day already behind us, shaded a step darker
                so the bar reads as progress before any label does. */}
            <span
              aria-hidden
              style={{ clipPath: `inset(0 ${100 - elapsed}% 0 0)` }}
              className="absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 rounded-full bg-foreground/8 transition-[clip-path] duration-700 ease-in-out-strong"
            />
            {blocks.map((block) => (
              <DayBarSegment
                key={block.event.id}
                block={block}
                now={now}
                handlers={handlers}
              />
            ))}
          </div>

          <div className="mt-2 flex justify-between text-xs text-muted-foreground tabular-nums">
            <span>{format(range.start, "HH:mm")}</span>
            <span>{format(range.end, "HH:mm")}</span>
          </div>

          {showMarker ? (
            // Moved with translate on a full-width layer, so the clock ticking
            // forward glides the marker instead of reflowing it.
            <div
              aria-hidden
              style={{ translate: `${nowOffset}% 0` }}
              className="pointer-events-none absolute inset-x-0 top-0 h-13 transition-[translate] duration-700 ease-in-out-strong"
            >
              <div className="absolute top-0 left-0 flex -translate-x-1/2 flex-col items-center">
                <span
                  style={{ animationDelay: "520ms" }}
                  className="h-5 animate-quiet-fade text-[11px] leading-none font-medium text-calendar-now tabular-nums"
                >
                  {formatNowLabel(now)}
                </span>
                <span className="mt-1 h-6 w-0.5 animate-bar-marker rounded-full bg-calendar-now ring-2 ring-card motion-reduce:animate-quiet-fade" />
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

export function DashboardTodayBarSkeleton() {
  return (
    <div className="flex flex-col gap-8 rounded-2xl border bg-card p-5 shadow-xs sm:p-7">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-9 w-64 max-w-full" />
        <Skeleton className="h-5 w-32" />
      </div>
      <div className="flex flex-col gap-2 pt-5">
        <Skeleton className="h-2.5 w-full rounded-full" />
        <div className="flex justify-between">
          <Skeleton className="h-4 w-10" />
          <Skeleton className="h-4 w-10" />
        </div>
      </div>
    </div>
  )
}
