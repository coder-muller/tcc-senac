"use client"

import { useLayoutEffect, useMemo, useRef } from "react"
import { isToday } from "date-fns"

import {
  ALL_DAY_ROW_HEIGHT,
  allDayTrackHeight,
  formatHourLabel,
  formatNowLabel,
  HOUR_HEIGHT,
  HOURS_IN_DAY,
  layoutAllDayEvents,
  layoutTimedEvents,
  minutesFromStartOfDay,
  TIME_GUTTER_WIDTH,
  toISODate,
  WEEK_DAY_MIN_WIDTH,
  weekdayShort,
  type CalendarEvent,
} from "@/lib/calendar"
import { CalendarEventBlock } from "@/components/protected/calendar/calendar-event-block"
import { cn } from "@/lib/utils"

const timeGutterClass = cn(
  "bg-background/90 backdrop-blur-2xl backdrop-saturate-100",
  "supports-backdrop-filter:bg-background/80",
  "[@media(prefers-reduced-transparency:reduce)]:bg-background [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none"
)

type CalendarTimeGridProps = {
  dates: Date[]
  events: CalendarEvent[]
  now: Date | null
  canUpdate: boolean
  canDelete: boolean
  waitingEnabled: boolean
  confirmationsEnabled: boolean
  deletingEventId: string | null
  cancelingEventId: string | null
  waitingEventId: string | null
  confirmingEventId: string | null
  removingPaymentEventId: string | null
  removingInstallmentsEventId: string | null
  deletingSeriesId: string | null
  onDayClick: (day: Date) => void
  onEdit: (event: CalendarEvent) => void
  onDelete: (event: CalendarEvent) => Promise<void>
  onCancel: (event: CalendarEvent) => Promise<void>
  onToggleWaiting: (event: CalendarEvent, waiting: boolean) => Promise<void>
  onToggleConfirmed: (event: CalendarEvent, confirmed: boolean) => Promise<void>
  onAddPayment: (event: CalendarEvent) => void
  onRemovePayment: (event: CalendarEvent) => Promise<void>
  onRemoveInstallments: (event: CalendarEvent) => Promise<void>
  onDeleteSeries: (event: CalendarEvent) => Promise<void>
}

export function CalendarTimeGrid({
  dates,
  events,
  now,
  canUpdate,
  canDelete,
  waitingEnabled,
  confirmationsEnabled,
  deletingEventId,
  cancelingEventId,
  waitingEventId,
  confirmingEventId,
  removingPaymentEventId,
  removingInstallmentsEventId,
  deletingSeriesId,
  onDayClick,
  onEdit,
  onDelete,
  onCancel,
  onToggleWaiting,
  onToggleConfirmed,
  onAddPayment,
  onRemovePayment,
  onRemoveInstallments,
  onDeleteSeries,
}: CalendarTimeGridProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const datesKey = dates.map(toISODate).join()
  const rangeStart = dates[0]
  const isWeek = dates.length > 1
  const todayIndex = dates.findIndex((day) => isToday(day))
  const showNow = now != null && todayIndex >= 0
  const nowTop = now ? (minutesFromStartOfDay(now) / 60) * HOUR_HEIGHT : 0

  const allDay = useMemo(
    () => layoutAllDayEvents(events, rangeStart, dates.length),
    [dates.length, events, rangeStart]
  )

  const timedByDay = useMemo(
    () => dates.map((day) => layoutTimedEvents(events, day)),
    [dates, events]
  )

  useLayoutEffect(() => {
    const root = scrollerRef.current

    if (!root) {
      return
    }

    if (todayIndex >= 0 && !now) {
      return
    }

    const hour = now ? Math.max(now.getHours() - 1, 0) : 7
    root.scrollTop = hour * HOUR_HEIGHT

    if (!isWeek || todayIndex < 0) {
      return
    }

    const minInnerWidth = TIME_GUTTER_WIDTH + dates.length * WEEK_DAY_MIN_WIDTH

    if (minInnerWidth > root.clientWidth) {
      // The gutter is sticky, so it floats over the scrolled content rather
      // than taking room beside it. A day only clears it once scrollLeft has
      // advanced by the gutter's own width, which is why the day's content
      // offset is not the anchor - that parks today underneath the hours.
      root.scrollLeft = todayIndex * WEEK_DAY_MIN_WIDTH
    }
    // Only re-anchor when the visible range changes, not every now tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- now is read once per range
  }, [datesKey, isWeek, showNow, todayIndex, dates.length])

  const innerMinWidth = isWeek
    ? TIME_GUTTER_WIDTH + dates.length * WEEK_DAY_MIN_WIDTH
    : undefined

  return (
    // The dock floats over the bottom of the phone, so the last hour has to be
    // able to scroll clear of it.
    <div
      ref={scrollerRef}
      className="min-h-0 flex-1 overflow-auto pb-20 md:pb-0"
    >
      <div
        className="flex min-h-full flex-col"
        style={{ minWidth: innerMinWidth }}
      >
        <div className={cn("sticky top-0 z-30 flex border-b", timeGutterClass)}>
          <div
            className={cn(
              "sticky left-0 z-40 shrink-0 border-r border-border/40",
              timeGutterClass
            )}
            style={{ width: TIME_GUTTER_WIDTH }}
          />
          <div
            className="grid min-w-0 flex-1"
            style={{
              gridTemplateColumns: `repeat(${dates.length}, minmax(0, 1fr))`,
            }}
          >
            {dates.map((day) => {
              const today = isToday(day)

              return (
                <button
                  key={toISODate(day)}
                  type="button"
                  aria-current={today ? "date" : undefined}
                  onClick={() => onDayClick(day)}
                  className={cn(
                    "flex h-12 flex-col items-center justify-center gap-0.5 border-l outline-none",
                    "transition-colors duration-150 ease-out",
                    "hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/50",
                    today && "bg-muted/30"
                  )}
                >
                  <span className="text-[10px] font-medium tracking-[0.14em] text-muted-foreground">
                    {weekdayShort(day)}
                  </span>
                  <span
                    className={cn(
                      "flex size-7 items-center justify-center text-sm tabular-nums",
                      today
                        ? "rounded-full bg-foreground font-medium text-background"
                        : "font-medium text-foreground"
                    )}
                  >
                    {day.getDate()}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div
          className={cn("sticky z-20 flex border-b", timeGutterClass)}
          style={{ top: 48 }}
        >
          <div
            className={cn(
              "sticky left-0 z-30 shrink-0 border-r border-border/40",
              timeGutterClass
            )}
            style={{ width: TIME_GUTTER_WIDTH }}
          />
          <div
            className="relative isolate z-0 min-w-0 flex-1"
            style={{ height: allDayTrackHeight(allDay.rowCount) }}
          >
            <div
              className="pointer-events-none absolute inset-0 grid"
              style={{
                gridTemplateColumns: `repeat(${dates.length}, minmax(0, 1fr))`,
              }}
            >
              {dates.map((day) => (
                <div
                  key={`all-day-col-${toISODate(day)}`}
                  className={cn("border-l", isToday(day) && "bg-muted/30")}
                />
              ))}
            </div>
            {allDay.rowCount > 0 ? (
              <div
                className="relative grid gap-x-1 gap-y-1 p-1"
                style={{
                  gridTemplateColumns: `repeat(${dates.length}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${allDay.rowCount}, ${ALL_DAY_ROW_HEIGHT}px)`,
                }}
              >
                {allDay.items.map((item) => (
                  <div
                    key={item.event.id}
                    className="min-w-0"
                    style={{
                      gridColumn: `${item.startCol + 1} / span ${item.span}`,
                      gridRow: item.row + 1,
                    }}
                  >
                    <CalendarEventBlock
                      event={item.event}
                      variant="all-day"
                      className="w-full"
                      canUpdate={canUpdate}
                      canDelete={canDelete}
                      waitingEnabled={waitingEnabled}
                      confirmationsEnabled={confirmationsEnabled}
                      isDeleting={deletingEventId === item.event.id}
                      isCanceling={cancelingEventId === item.event.id}
                      isTogglingWaiting={waitingEventId === item.event.id}
                      isTogglingConfirmed={confirmingEventId === item.event.id}
                      isRemovingPayment={
                        removingPaymentEventId === item.event.id
                      }
                      isRemovingInstallments={
                        removingInstallmentsEventId === item.event.id
                      }
                      isDeletingSeries={deletingSeriesId === item.event.id}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      onCancel={onCancel}
                      onToggleWaiting={onToggleWaiting}
                      onToggleConfirmed={onToggleConfirmed}
                      onAddPayment={onAddPayment}
                      onRemovePayment={onRemovePayment}
                      onRemoveInstallments={onRemoveInstallments}
                      onDeleteSeries={onDeleteSeries}
                    />
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <div
          className="relative flex"
          style={{ height: HOURS_IN_DAY * HOUR_HEIGHT }}
        >
          <div
            className={cn(
              "sticky left-0 z-20 shrink-0 border-r border-border/40",
              timeGutterClass
            )}
            style={{ width: TIME_GUTTER_WIDTH }}
          >
            {Array.from({ length: HOURS_IN_DAY }, (_, hour) => (
              <div
                key={hour}
                className="relative"
                style={{ height: HOUR_HEIGHT }}
              >
                {hour > 0 ? (
                  <span className="absolute top-0 right-2 -translate-y-1/2 font-mono text-[10px] text-muted-foreground tabular-nums">
                    {formatHourLabel(hour)}
                  </span>
                ) : null}
              </div>
            ))}
            {showNow ? (
              <div
                className="pointer-events-none absolute right-2 z-20 -translate-y-1/2"
                style={{ top: nowTop }}
              >
                <span className="rounded-sm bg-background/80 px-1 font-mono text-[10px] font-medium text-calendar-now tabular-nums">
                  {formatNowLabel(now)}
                </span>
              </div>
            ) : null}
          </div>

          <div className="relative isolate z-0 min-w-0 flex-1">
            <div className="absolute inset-0">
              {Array.from({ length: HOURS_IN_DAY }, (_, hour) => (
                <div
                  key={hour}
                  className="border-t border-border/70"
                  style={{ height: HOUR_HEIGHT }}
                />
              ))}
            </div>
            <div
              className="absolute inset-0 grid"
              style={{
                gridTemplateColumns: `repeat(${dates.length}, minmax(0, 1fr))`,
              }}
            >
              {dates.map((day, index) => (
                <div
                  key={`timed-${toISODate(day)}`}
                  className={cn(
                    "relative border-l",
                    isToday(day) && "bg-muted/30"
                  )}
                >
                  {timedByDay[index].map((laid) => (
                    <CalendarEventBlock
                      key={laid.event.id}
                      event={laid.event}
                      variant="timed"
                      layout={laid}
                      canUpdate={canUpdate}
                      canDelete={canDelete}
                      waitingEnabled={waitingEnabled}
                      confirmationsEnabled={confirmationsEnabled}
                      isDeleting={deletingEventId === laid.event.id}
                      isCanceling={cancelingEventId === laid.event.id}
                      isTogglingWaiting={waitingEventId === laid.event.id}
                      isTogglingConfirmed={confirmingEventId === laid.event.id}
                      isRemovingPayment={
                        removingPaymentEventId === laid.event.id
                      }
                      isRemovingInstallments={
                        removingInstallmentsEventId === laid.event.id
                      }
                      isDeletingSeries={deletingSeriesId === laid.event.id}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      onCancel={onCancel}
                      onToggleWaiting={onToggleWaiting}
                      onToggleConfirmed={onToggleConfirmed}
                      onAddPayment={onAddPayment}
                      onRemovePayment={onRemovePayment}
                      onRemoveInstallments={onRemoveInstallments}
                      onDeleteSeries={onDeleteSeries}
                    />
                  ))}
                </div>
              ))}
            </div>
            {showNow ? (
              <div
                className="pointer-events-none absolute right-0 left-0 z-20"
                style={{ top: nowTop }}
              >
                <div className="relative h-px bg-calendar-now">
                  <span className="absolute top-1/2 left-0 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-calendar-now" />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
