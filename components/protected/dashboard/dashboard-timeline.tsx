"use client"

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { format, isSameDay } from "date-fns"
import { ptBR } from "date-fns/locale"

import {
  ALL_DAY_ROW_HEIGHT,
  allDayTrackHeight,
  formatHourLabel,
  formatNowLabel,
  HOURS_IN_DAY,
  layoutAllDayEvents,
  toISODate,
  weekdayShort,
  type CalendarEvent,
} from "@/lib/calendar"
import {
  dominantDayIndex,
  lanesHeight,
  layoutWeekTimeline,
  snapTimelineOffset,
  timelineDateAt,
  timelineDayAnchor,
  timelineOffset,
  TIMELINE_DAY_WIDTH,
  TIMELINE_HOUR_WIDTH,
  TIMELINE_MAX_LANES_HEIGHT,
  TIMELINE_SLOT_MINUTES,
} from "@/lib/dashboard/timeline"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

import {
  DashboardTimelineAllDayBlock,
  DashboardTimelineBlock,
} from "./dashboard-timeline-block"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  UndoIcon,
  Add01Icon,
  Calendar03Icon,
  Location01Icon,
} from "@hugeicons/core-free-icons"

const DAY_HEADER_HEIGHT = 48
const RULER_HEIGHT = 30
const LANES_PADDING = 16
/**
 * Where the anchored moment sits across the viewport. A quarter in keeps it
 * clear of the edge while leaving most of the track ahead of it, which is the
 * direction the day actually runs.
 */
const ANCHOR_FRACTION = 0.25
const KEYBOARD_STEP = TIMELINE_HOUR_WIDTH * 3
const SCROLL_MIN_DURATION = 260
const SCROLL_MAX_DURATION = 520
/** Pixels per millisecond, so a longer jump takes a little longer. */
const SCROLL_SPEED = 12
const DRAG_THRESHOLD = 5

export type TimelineEventHandlers = {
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

type DashboardTimelineProps = {
  days: Date[]
  events: CalendarEvent[]
  now: Date
  today: Date
  focusedDate: Date
  /** Bumped only by an explicit day pick, so scroll-spy never fights back. */
  focusRequest: number
  canCreate: boolean
  onFocusDay: (date: Date) => void
  onCreateAt: (date: Date) => void
} & TimelineEventHandlers

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
}

function capitalizePt(value: string) {
  if (!value) return value

  return value.charAt(0).toLocaleUpperCase("pt-BR") + value.slice(1)
}

export function DashboardTimeline({
  days,
  events,
  now,
  today,
  focusedDate,
  focusRequest,
  canCreate,
  onFocusDay,
  onCreateAt,
  ...handlers
}: DashboardTimelineProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef(0)
  const scrollAnimationRef = useRef(0)
  const anchoredWeekRef = useRef<string | null>(null)
  const followedNowRef = useRef<number | null>(null)
  const panRef = useRef({ active: false, moved: false, x: 0, scroll: 0 })
  /**
   * Set right before the track is moved from here, and consumed by the scroll
   * event that move produces. What is left over is the reader's own scrolling -
   * the native scrollbar included, which reaches us through no other event.
   */
  const programmaticScrollRef = useRef(false)
  const suppressClickRef = useRef(false)

  const weekStart = days[0]
  const totalWidth = days.length * TIMELINE_DAY_WIDTH
  const nowLeft = timelineOffset(now, weekStart)
  const nowInWeek = nowLeft >= 0 && nowLeft <= totalWidth

  const [isPanning, setIsPanning] = useState(false)
  /**
   * While following, the track re-anchors itself as the clock advances, so the
   * now marker holds its place on screen and the week slides beneath it. Any
   * deliberate move by the reader hands control back to them.
   */
  const [following, setFollowing] = useState(nowInWeek)
  const [handledFocusRequest, setHandledFocusRequest] = useState(focusRequest)
  /**
   * Whether now has left the viewport, which decides what the button offers:
   * a journey back, or simply picking the clock up again from where you are.
   */
  const [nowOutOfView, setNowOutOfView] = useState(false)
  /** Only one block is ever open, so opening a second closes the first. */
  const [expandedId, setExpandedId] = useState<string | null>(null)

  // Picking a day is a destination of its own, so it takes over from follow.
  // Adjusted during render rather than in an effect, which would cascade.
  if (focusRequest !== handledFocusRequest) {
    setHandledFocusRequest(focusRequest)
    setFollowing(false)
  }

  const timed = useMemo(
    () => layoutWeekTimeline(events, weekStart, days.length),
    [days.length, events, weekStart]
  )
  const allDay = useMemo(
    () => layoutAllDayEvents(events, weekStart, days.length),
    [days.length, events, weekStart]
  )

  const headerHeight =
    DAY_HEADER_HEIGHT +
    RULER_HEIGHT +
    (allDay.rowCount > 0 ? allDayTrackHeight(allDay.rowCount) : 0)
  const contentHeight = lanesHeight(timed.laneCount) + LANES_PADDING * 2
  const isEmpty = timed.items.length === 0 && allDay.items.length === 0

  const setScrollLeft = useCallback(
    (scroller: HTMLDivElement, value: number) => {
      if (scroller.scrollLeft === value) return

      programmaticScrollRef.current = true
      scroller.scrollLeft = value
    },
    []
  )

  /**
   * Chrome drops native smooth scrolling on a track this wide, so the easing
   * runs here - which also keeps the curve in step with the rest of the UI.
   */
  const animateScrollLeft = useCallback(
    (target: number, smooth: boolean) => {
      const scroller = scrollerRef.current

      if (!scroller) return

      if (scrollAnimationRef.current) {
        cancelAnimationFrame(scrollAnimationRef.current)
        scrollAnimationRef.current = 0
      }

      const clamped = Math.min(
        Math.max(target, 0),
        scroller.scrollWidth - scroller.clientWidth
      )

      if (!smooth || prefersReducedMotion()) {
        setScrollLeft(scroller, clamped)
        return
      }

      const from = scroller.scrollLeft
      const distance = clamped - from

      if (distance === 0) return

      const duration = Math.min(
        SCROLL_MAX_DURATION,
        Math.max(SCROLL_MIN_DURATION, Math.abs(distance) / SCROLL_SPEED)
      )
      const startedAt = performance.now()

      const step = (time: number) => {
        const progress = Math.min((time - startedAt) / duration, 1)
        const eased = 1 - Math.pow(1 - progress, 3)

        setScrollLeft(scroller, from + distance * eased)
        scrollAnimationRef.current =
          progress < 1 ? requestAnimationFrame(step) : 0
      }

      scrollAnimationRef.current = requestAnimationFrame(step)
    },
    [setScrollLeft]
  )

  const scrollToOffset = useCallback(
    (offset: number, smooth: boolean) => {
      const scroller = scrollerRef.current
      const inset = scroller ? scroller.clientWidth * ANCHOR_FRACTION : 0

      animateScrollLeft(offset - inset, smooth)
    },
    [animateScrollLeft]
  )

  const syncNowVisibility = useCallback(() => {
    const scroller = scrollerRef.current

    if (!scroller || !nowInWeek) {
      setNowOutOfView(false)
      return
    }

    setNowOutOfView(
      nowLeft < scroller.scrollLeft ||
        nowLeft > scroller.scrollLeft + scroller.clientWidth
    )
  }, [nowInWeek, nowLeft])

  /** Any move the reader makes themselves drops the track out of follow. */
  const releaseFollow = useCallback(() => {
    setFollowing(false)
  }, [])

  const followNow = useCallback(() => {
    followedNowRef.current = nowLeft
    scrollToOffset(nowLeft, true)
    setFollowing(true)
  }, [nowLeft, scrollToOffset])

  const weekKey = toISODate(weekStart)

  useLayoutEffect(() => {
    if (anchoredWeekRef.current === weekKey) return

    anchoredWeekRef.current = weekKey

    // Opening on the current week puts you at the clock, following it. Any
    // other week has no now to hold, so it falls back to the day's anchor.
    if (nowInWeek) {
      followedNowRef.current = nowLeft
      scrollToOffset(nowLeft, false)
      return
    }

    scrollToOffset(
      timelineOffset(timelineDayAnchor(events, focusedDate, now), weekStart),
      false
    )
    // Anchors on mount and again when the week rolls over under an open page;
    // every other move is driven by focusRequest.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- anchor per week
  }, [weekKey])

  useEffect(() => {
    if (focusRequest === 0) return

    scrollToOffset(
      timelineOffset(timelineDayAnchor(events, focusedDate, now), weekStart),
      true
    )
    // Only an explicit day pick moves the track.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- driven by focusRequest
  }, [focusRequest])

  /**
   * The clock ticks every 30s, which is about 1.3px of track - too small to
   * animate, so it is applied straight. Only an actual change in the marker's
   * position moves anything, which keeps entering follow mode from fighting
   * the eased scroll that put us there.
   */
  useEffect(() => {
    if (!following || !nowInWeek) {
      followedNowRef.current = null
      return
    }

    if (followedNowRef.current === null) {
      followedNowRef.current = nowLeft
      return
    }

    if (followedNowRef.current === nowLeft) return

    followedNowRef.current = nowLeft
    scrollToOffset(nowLeft, false)
  }, [following, nowInWeek, nowLeft, scrollToOffset])

  /** The anchor is a fraction of the viewport, so a resize moves it. */
  useEffect(() => {
    if (!following || !nowInWeek) return

    function reanchor() {
      scrollToOffset(nowLeft, false)
    }

    window.addEventListener("resize", reanchor)

    return () => window.removeEventListener("resize", reanchor)
  }, [following, nowInWeek, nowLeft, scrollToOffset])

  useEffect(() => {
    syncNowVisibility()
  }, [syncNowVisibility])

  useEffect(
    () => () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current)
      if (scrollAnimationRef.current) {
        cancelAnimationFrame(scrollAnimationRef.current)
      }
    },
    []
  )

  function handleScroll() {
    // Panning already handed control back on the first moved pixel; anything
    // else that got here without passing through a handler is the scrollbar.
    if (programmaticScrollRef.current) {
      programmaticScrollRef.current = false
    } else if (following) {
      releaseFollow()
    }

    if (frameRef.current) return

    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0

      const scroller = scrollerRef.current

      if (!scroller) return

      const index = dominantDayIndex(
        scroller.scrollLeft,
        scroller.clientWidth,
        days.length
      )

      if (!isSameDay(days[index], focusedDate)) {
        onFocusDay(days[index])
      }

      syncNowVisibility()
    })
  }

  function handlePointerDown(pointerEvent: React.PointerEvent<HTMLDivElement>) {
    const scroller = scrollerRef.current

    if (!scroller || pointerEvent.button !== 0) return

    if (scrollAnimationRef.current) {
      cancelAnimationFrame(scrollAnimationRef.current)
      scrollAnimationRef.current = 0
    }

    panRef.current = {
      active: true,
      moved: false,
      x: pointerEvent.clientX,
      scroll: scroller.scrollLeft,
    }
  }

  function handlePointerMove(pointerEvent: React.PointerEvent<HTMLDivElement>) {
    const scroller = scrollerRef.current
    const pan = panRef.current

    if (!scroller || !pan.active) return

    const delta = pointerEvent.clientX - pan.x

    if (!pan.moved) {
      if (Math.abs(delta) < DRAG_THRESHOLD) return

      pan.moved = true
      releaseFollow()
      setExpandedId(null)
      setIsPanning(true)
      scroller.setPointerCapture(pointerEvent.pointerId)
    }

    scroller.scrollLeft = pan.scroll - delta
  }

  function endPan(pointerEvent: React.PointerEvent<HTMLDivElement>) {
    const pan = panRef.current

    if (!pan.active) return

    if (pan.moved) {
      suppressClickRef.current = true
      setIsPanning(false)
      scrollerRef.current?.releasePointerCapture(pointerEvent.pointerId)
    }

    pan.active = false
    pan.moved = false
  }

  function handleWheel(wheelEvent: React.WheelEvent<HTMLDivElement>) {
    // A vertical wheel here is the page scrolling past the timeline, not a
    // move along it - only a sideways gesture hands control back to the reader.
    if (Math.abs(wheelEvent.deltaX) > Math.abs(wheelEvent.deltaY)) {
      releaseFollow()
    }
  }

  function handleClickCapture(mouseEvent: React.MouseEvent<HTMLDivElement>) {
    if (!suppressClickRef.current) return

    suppressClickRef.current = false
    mouseEvent.preventDefault()
    mouseEvent.stopPropagation()
  }

  function handleKeyDown(keyEvent: React.KeyboardEvent<HTMLDivElement>) {
    const scroller = scrollerRef.current

    if (!scroller) return

    if (keyEvent.key === "Escape" && expandedId) {
      keyEvent.preventDefault()
      setExpandedId(null)
      return
    }

    if (keyEvent.key === "ArrowRight") {
      keyEvent.preventDefault()
      releaseFollow()
      animateScrollLeft(scroller.scrollLeft + KEYBOARD_STEP, true)
      return
    }

    if (keyEvent.key === "ArrowLeft") {
      keyEvent.preventDefault()
      releaseFollow()
      animateScrollLeft(scroller.scrollLeft - KEYBOARD_STEP, true)
    }
  }

  function handleLaneClick(mouseEvent: React.MouseEvent<HTMLDivElement>) {
    // Dismissing the open card is what this click means; creating an event
    // here would punish a reader who just wanted to put the card away.
    if (expandedId) {
      setExpandedId(null)
      return
    }

    if (!canCreate) return

    const bounds = mouseEvent.currentTarget.getBoundingClientRect()
    const offset = snapTimelineOffset(mouseEvent.clientX - bounds.left)

    onCreateAt(timelineDateAt(offset, weekStart, days.length))
  }

  const slotWidth = (TIMELINE_SLOT_MINUTES / 60) * TIMELINE_HOUR_WIDTH
  const gridStyle = {
    backgroundImage: [
      `repeating-linear-gradient(to right, var(--border) 0 1px, transparent 1px ${TIMELINE_DAY_WIDTH}px)`,
      `repeating-linear-gradient(to right, color-mix(in oklch, var(--border) 60%, transparent) 0 1px, transparent 1px ${TIMELINE_HOUR_WIDTH}px)`,
      `repeating-linear-gradient(to right, color-mix(in oklch, var(--border) 26%, transparent) 0 1px, transparent 1px ${slotWidth}px)`,
    ].join(","),
  }

  return (
    <div className="relative w-full min-w-0">
      <div
        ref={scrollerRef}
        tabIndex={0}
        role="group"
        aria-label="Linha do tempo da semana"
        onScroll={handleScroll}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endPan}
        onPointerCancel={endPan}
        onClickCapture={handleClickCapture}
        style={{ maxHeight: headerHeight + TIMELINE_MAX_LANES_HEIGHT }}
        className={cn(
          "overflow-auto overscroll-x-contain outline-none",
          "focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
          isPanning ? "cursor-grabbing" : "cursor-grab"
        )}
      >
        <div className="relative" style={{ width: totalWidth }}>
          <div className="sticky top-0 z-30 border-b bg-background">
            <div className="flex" style={{ height: DAY_HEADER_HEIGHT }}>
              {days.map((day) => {
                const isToday = isSameDay(day, today)

                return (
                  <div
                    key={`head-${toISODate(day)}`}
                    style={{ width: TIMELINE_DAY_WIDTH }}
                    className="flex items-center border-l first:border-l-0"
                  >
                    <span className="sticky left-0 flex items-baseline gap-2 bg-background py-1 pr-5 pl-4">
                      <span
                        className={cn(
                          "text-[11px] font-medium tracking-[0.14em] uppercase",
                          isToday
                            ? "text-foreground"
                            : "text-muted-foreground/70"
                        )}
                      >
                        {weekdayShort(day)}
                      </span>
                      <span
                        className={cn(
                          "font-heading text-base font-semibold tabular-nums",
                          isToday ? "text-foreground" : "text-muted-foreground"
                        )}
                      >
                        {day.getDate()}
                      </span>
                    </span>
                  </div>
                )
              })}
            </div>

            <div
              className="relative border-t border-border/40"
              style={{ height: RULER_HEIGHT }}
            >
              {days.map((day, dayIndex) =>
                Array.from({ length: HOURS_IN_DAY }, (_, hour) => (
                  <span
                    key={`hour-${toISODate(day)}-${hour}`}
                    className="absolute top-1/2 -translate-y-1/2 pl-2 font-mono text-[11px] leading-none text-muted-foreground/70 tabular-nums"
                    style={{
                      left:
                        dayIndex * TIMELINE_DAY_WIDTH +
                        hour * TIMELINE_HOUR_WIDTH,
                    }}
                  >
                    {formatHourLabel(hour)}
                  </span>
                ))
              )}
              {nowInWeek ? (
                <span
                  className="absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-md bg-calendar-now px-1.5 py-0.5 font-mono text-[10px] leading-none font-medium text-background tabular-nums"
                  style={{ left: nowLeft }}
                >
                  {formatNowLabel(now)}
                </span>
              ) : null}
            </div>

            {allDay.rowCount > 0 ? (
              <div
                className="relative border-t border-border/40"
                style={{ height: allDayTrackHeight(allDay.rowCount) }}
              >
                {allDay.items.map((item) => (
                  <DashboardTimelineAllDayBlock
                    key={item.event.id}
                    left={item.startCol * TIMELINE_DAY_WIDTH + 4}
                    width={item.span * TIMELINE_DAY_WIDTH - 8}
                    top={5 + item.row * ALL_DAY_ROW_HEIGHT}
                    event={item.event}
                    canUpdate={handlers.canUpdate}
                    canDelete={handlers.canDelete}
                    waitingEnabled={handlers.waitingEnabled}
                    confirmationsEnabled={handlers.confirmationsEnabled}
                    isDeleting={handlers.deletingEventId === item.event.id}
                    isCanceling={handlers.cancelingEventId === item.event.id}
                    isTogglingWaiting={
                      handlers.waitingEventId === item.event.id
                    }
                    isTogglingConfirmed={
                      handlers.confirmingEventId === item.event.id
                    }
                    isRemovingPayment={
                      handlers.removingPaymentEventId === item.event.id
                    }
                    isRemovingInstallments={
                      handlers.removingInstallmentsEventId === item.event.id
                    }
                    isDeletingSeries={
                      handlers.deletingSeriesId === item.event.id
                    }
                    onEdit={handlers.onEdit}
                    onDelete={handlers.onDelete}
                    onCancel={handlers.onCancel}
                    onToggleWaiting={handlers.onToggleWaiting}
                    onToggleConfirmed={handlers.onToggleConfirmed}
                    onAddPayment={handlers.onAddPayment}
                    onRemovePayment={handlers.onRemovePayment}
                    onRemoveInstallments={handlers.onRemoveInstallments}
                    onDeleteSeries={handlers.onDeleteSeries}
                  />
                ))}
              </div>
            ) : null}
          </div>

          <div className="relative" style={{ height: contentHeight }}>
            <div
              onClick={handleLaneClick}
              style={gridStyle}
              className="absolute inset-0"
            />

            {nowInWeek ? (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 z-20 w-px bg-calendar-now"
                style={{ left: nowLeft }}
              >
                <span className="absolute top-0 -left-[3px] size-[7px] rounded-full bg-calendar-now" />
              </div>
            ) : null}

            <div
              className="pointer-events-none absolute inset-x-0"
              style={{ top: LANES_PADDING, bottom: LANES_PADDING }}
            >
              {timed.items.map((item) => (
                <DashboardTimelineBlock
                  key={item.event.id}
                  layout={item}
                  now={now}
                  expanded={expandedId === item.event.id}
                  onToggle={() =>
                    setExpandedId((current) =>
                      current === item.event.id ? null : item.event.id
                    )
                  }
                  event={item.event}
                  canUpdate={handlers.canUpdate}
                  canDelete={handlers.canDelete}
                  waitingEnabled={handlers.waitingEnabled}
                  confirmationsEnabled={handlers.confirmationsEnabled}
                  isDeleting={handlers.deletingEventId === item.event.id}
                  isCanceling={handlers.cancelingEventId === item.event.id}
                  isTogglingWaiting={handlers.waitingEventId === item.event.id}
                  isTogglingConfirmed={
                    handlers.confirmingEventId === item.event.id
                  }
                  isRemovingPayment={
                    handlers.removingPaymentEventId === item.event.id
                  }
                  isRemovingInstallments={
                    handlers.removingInstallmentsEventId === item.event.id
                  }
                  isDeletingSeries={handlers.deletingSeriesId === item.event.id}
                  onEdit={handlers.onEdit}
                  onDelete={handlers.onDelete}
                  onCancel={handlers.onCancel}
                  onToggleWaiting={handlers.onToggleWaiting}
                  onToggleConfirmed={handlers.onToggleConfirmed}
                  onAddPayment={handlers.onAddPayment}
                  onRemovePayment={handlers.onRemovePayment}
                  onRemoveInstallments={handlers.onRemoveInstallments}
                  onDeleteSeries={handlers.onDeleteSeries}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {isEmpty ? (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center"
          style={{ top: headerHeight }}
        >
          <Empty className="pointer-events-auto w-auto max-w-xs flex-none gap-3 rounded-2xl border-0 bg-background/80 p-8 backdrop-blur-sm">
            <EmptyHeader className="gap-1">
              <EmptyMedia variant="icon">
                <HugeiconsIcon icon={Calendar03Icon} strokeWidth={2} />
              </EmptyMedia>
              <EmptyTitle>Semana livre</EmptyTitle>
              <EmptyDescription>
                {canCreate
                  ? "Clique num horário da grade para marcar."
                  : "Nada marcado para estes dias."}
              </EmptyDescription>
            </EmptyHeader>
            {canCreate ? (
              <EmptyContent>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    onCreateAt(timelineDayAnchor(events, today, now))
                  }
                >
                  <HugeiconsIcon
                    icon={Add01Icon}
                    strokeWidth={2}
                    data-icon="inline-start"
                  />
                  Novo evento
                </Button>
              </EmptyContent>
            ) : null}
          </Empty>
        </div>
      ) : null}

      {nowInWeek && !following ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={followNow}
          className="absolute right-6 bottom-5 z-20 shadow-sm"
          aria-label={`${
            nowOutOfView ? "Voltar para agora" : "Acompanhar agora"
          }, ${capitalizePt(format(now, "EEEE HH:mm", { locale: ptBR }))}`}
        >
          {/* Out of view, the click is a journey; in view, it only picks the
              clock back up - and a return arrow would promise a trip that
              never happens. */}
          {nowOutOfView ? (
            <>
              <HugeiconsIcon
                icon={UndoIcon}
                strokeWidth={2}
                data-icon="inline-start"
              />
              Voltar para agora
            </>
          ) : (
            <>
              <HugeiconsIcon
                icon={Location01Icon}
                strokeWidth={2}
                data-icon="inline-start"
              />
              Acompanhar
            </>
          )}
        </Button>
      ) : null}
    </div>
  )
}
