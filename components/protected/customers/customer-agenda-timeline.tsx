"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import {
  differenceInCalendarDays,
  format,
  isSameMonth,
  isSameYear,
} from "date-fns"
import { ptBR } from "date-fns/locale"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  CheckmarkBadgeIcon,
  Clock01Icon,
  Layers01Icon,
} from "@hugeicons/core-free-icons"

import {
  formatTimeRange,
  getEventPaymentState,
  isEventCanceled,
  isEventWaiting,
  toISODate,
  type CalendarEvent,
} from "@/lib/calendar"
import { formatBRL } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { RowCollapse } from "@/components/protected/list/row-collapse"
import type { RowMotion } from "@/components/protected/list/use-row-motion"

import { CustomerAgendaRowActions } from "./customer-agenda-row-actions"

function calendarHref(event: CalendarEvent) {
  return `/calendar?date=${toISODate(event.start)}`
}

/**
 * Events are often titled after the customer, which says nothing on the
 * customer's own page; the description is what tells them apart.
 */
function eventLabel(event: CalendarEvent) {
  return event.description?.trim() || event.title
}

function isPast(event: CalendarEvent, now: Date | null) {
  return now !== null && event.end <= now
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function formatMonth(date: Date, now: Date) {
  const pattern = isSameYear(date, now) ? "MMMM" : "MMMM 'de' yyyy"

  return capitalize(format(date, pattern, { locale: ptBR }))
}

/** "Agora", "Hoje às 14:00", "Amanhã às 9:30", "Em 12 dias". */
function formatWhen(event: CalendarEvent, now: Date) {
  if (event.start <= now && event.end > now) return "Acontecendo agora"

  const days = differenceInCalendarDays(event.start, now)
  const time = event.allDay ? null : format(event.start, "HH:mm")

  if (days === 0) return time ? `Hoje às ${time}` : "Hoje"
  if (days === 1) return time ? `Amanhã às ${time}` : "Amanhã"
  if (days < 7) {
    const weekday = format(event.start, "EEEE", { locale: ptBR })
    return capitalize(time ? `${weekday} às ${time}` : weekday)
  }

  return `Em ${days} dias`
}

function Pill({
  tone = "muted",
  icon,
  children,
}: {
  tone?: "muted" | "destructive" | "waiting" | "surface"
  icon?: Parameters<typeof HugeiconsIcon>[0]["icon"]
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center gap-1 rounded-full px-2 text-[11px] font-medium whitespace-nowrap tabular-nums",
        tone === "muted" && "bg-muted text-muted-foreground",
        tone === "surface" &&
          "bg-background/70 text-foreground/80 ring-1 ring-foreground/5",
        tone === "destructive" && "bg-destructive/10 text-destructive",
        tone === "waiting" && "bg-calendar-waiting/10 text-calendar-waiting"
      )}
    >
      {icon ? (
        <HugeiconsIcon
          icon={icon}
          strokeWidth={2}
          aria-hidden
          className="size-3"
        />
      ) : null}
      {children}
    </span>
  )
}

function EventPills({
  event,
  surface = false,
}: {
  event: CalendarEvent
  surface?: boolean
}) {
  const muted = surface ? "surface" : "muted"

  if (isEventCanceled(event)) {
    return <Pill tone="destructive">Cancelado</Pill>
  }

  const pills: ReactNode[] = []

  if (isEventWaiting(event)) {
    pills.push(
      <Pill key="waiting" tone="waiting" icon={Clock01Icon}>
        Em espera
      </Pill>
    )
  }

  const paymentState = getEventPaymentState(event)

  if (paymentState === "paid") {
    pills.push(
      <Pill key="paid" tone={muted} icon={CheckmarkBadgeIcon}>
        Pago
      </Pill>
    )
  } else if (paymentState === "partial" && event.installments) {
    pills.push(
      <Pill key="partial" tone={muted}>
        {`${event.installments.paid}/${event.installments.total} pagas`}
      </Pill>
    )
  }

  return pills.length > 0 ? <>{pills}</> : null
}

/** "Sessão 3/8 · R$ 180,00": what the block says under its title. */
function EventMeta({ event }: { event: CalendarEvent }) {
  const label = eventLabel(event)
  const amount = event.installments?.totalAmount
  const parts = [
    event.series ? `Sessão ${event.series.number}/${event.series.total}` : null,
    amount && amount !== "0.00" ? formatBRL(amount) : null,
    !event.series && label !== event.title ? event.title : null,
  ].filter(Boolean)

  if (parts.length === 0) return null

  return (
    <span className="flex min-w-0 items-center gap-1.5 truncate text-xs text-muted-foreground tabular-nums">
      {event.series ? (
        <HugeiconsIcon
          icon={Layers01Icon}
          strokeWidth={2}
          aria-hidden
          className="size-3 shrink-0"
        />
      ) : null}
      <span className="truncate">{parts.join(" · ")}</span>
    </span>
  )
}

type NextUpProps = {
  event: CalendarEvent
  now: Date
}

/**
 * What is coming next, held above the list on the event's own colour: the
 * one appointment someone opening this page most often wants.
 */
export function CustomerAgendaNextUp({ event, now }: NextUpProps) {
  const label = eventLabel(event)
  const isLive = event.start <= now && event.end > now

  return (
    <article
      data-event-tone={event.tone}
      aria-label="Próximo evento"
      className="group/next relative isolate flex items-stretch gap-4 overflow-hidden rounded-xl bg-(--event-bg) p-3 pr-4 ring-1 ring-(--event-accent)/15 sm:gap-5"
    >
      <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-lg bg-background/80 py-2 shadow-xs ring-1 ring-foreground/5 sm:w-[4.5rem]">
        <span className="text-[11px] font-medium text-(--event-accent)">
          {format(event.start, "EEE", { locale: ptBR }).replace(".", "")}
        </span>
        <span className="font-heading text-[1.75rem]/none font-semibold tracking-tight tabular-nums">
          {format(event.start, "d")}
        </span>
        <span className="text-[11px] text-muted-foreground">
          {format(event.start, "MMM", { locale: ptBR }).replace(".", "")}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
        <p className="flex items-center gap-1.5 text-xs font-medium text-(--event-accent)">
          {isLive ? (
            <span aria-hidden className="relative flex size-2">
              <span className="absolute inset-0 rounded-full bg-(--event-accent) opacity-60 motion-safe:animate-ping" />
              <span className="relative size-2 rounded-full bg-(--event-accent)" />
            </span>
          ) : null}
          {formatWhen(event, now)}
        </p>
        <Link
          href={calendarHref(event)}
          className="truncate font-heading text-lg/tight font-semibold tracking-tight outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring/60"
          title={label}
        >
          {label}
        </Link>
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground tabular-nums">
          <span>{formatTimeRange(event.start, event.end, event.allDay)}</span>
          {event.series ? (
            <span className="text-xs">
              Sessão {event.series.number} de {event.series.total}
            </span>
          ) : null}
        </span>
      </div>

      <div className="hidden shrink-0 flex-col items-end justify-center gap-1.5 sm:flex">
        <EventPills event={event} surface />
      </div>
    </article>
  )
}

export type AgendaGroup = {
  key: string
  label: string
  /** The list runs future → past; the "now" line sits before the first past group. */
  isPast: boolean
  events: CalendarEvent[]
}

/**
 * Consecutive events of one month form a group. A month that holds both
 * future and past events splits at "now", so the line has somewhere to sit.
 */
export function groupAgendaByMonth(
  events: CalendarEvent[],
  now: Date,
  splitAtNow: boolean
): AgendaGroup[] {
  const groups: AgendaGroup[] = []
  const seenKeys = new Map<string, number>()

  for (const event of events) {
    const past = splitAtNow && event.end <= now
    const last = groups[groups.length - 1]
    const lastEvent = last?.events[last.events.length - 1]

    if (
      last &&
      lastEvent &&
      last.isPast === past &&
      isSameMonth(lastEvent.start, event.start)
    ) {
      last.events.push(event)
      continue
    }

    // The section comes from the event itself, so a month that holds both
    // past and future events keeps two keys even when the list is not split
    // at "now"; a month that comes back later in the order gets a counter.
    const baseKey = `${format(event.start, "yyyy-MM")}-${event.end <= now ? "past" : "next"}`
    const repeats = (seenKeys.get(baseKey) ?? 0) + 1
    seenKeys.set(baseKey, repeats)

    groups.push({
      // Stable while rows come and go, so a group does not remount when its
      // first event is removed.
      key: repeats === 1 ? baseKey : `${baseKey}-${repeats}`,
      label: formatMonth(event.start, now),
      isPast: past,
      events: [event],
    })
  }

  return groups
}

function NowLine({ now }: { now: Date }) {
  return (
    <li
      aria-label="Agora"
      className="relative flex items-center gap-3 py-3 pr-4 pl-[4.75rem]"
    >
      <span
        aria-hidden
        className="absolute top-1/2 left-[3.25rem] size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand ring-4 ring-brand/15"
      />
      <span aria-hidden className="h-px flex-1 bg-brand/30" />
      <span className="text-xs font-medium text-brand tabular-nums">
        Agora · {format(now, "d 'de' MMM, HH:mm", { locale: ptBR })}
      </span>
      <span aria-hidden className="h-px w-6 bg-brand/30" />
    </li>
  )
}

type TimelineRowProps = {
  event: CalendarEvent
  now: Date | null
  showDay: boolean
  selected: boolean
  canSelect: boolean
  isSelecting: boolean
  showActions: boolean
  canUpdate: boolean
  canDelete: boolean
  isBusy: boolean
  motion: RowMotion | undefined
  onSelectedChange: (selected: boolean) => void
  onRestore: () => void
  onDelete: () => void
}

function TimelineRow({
  event,
  now,
  showDay,
  selected,
  canSelect,
  isSelecting,
  showActions,
  canUpdate,
  canDelete,
  isBusy,
  motion,
  onSelectedChange,
  onRestore,
  onDelete,
}: TimelineRowProps) {
  const label = eventLabel(event)
  const canceled = isEventCanceled(event)
  const past = isPast(event, now)

  return (
    <RowCollapse
      as="li"
      rowId={event.id}
      motion={motion}
      className="group/row relative"
    >
      <div className="flex items-stretch gap-0 pr-2 sm:pr-3">
        {/* Selecting hides behind the day until a row is touched; touch screens
          have no hover, so the box stays out there. */}
        <div className="flex w-10 shrink-0 items-center justify-center">
          {canSelect ? (
            <Checkbox
              aria-label={`Selecionar ${label}`}
              checked={selected}
              onCheckedChange={(checked) => onSelectedChange(checked === true)}
              className={cn(
                "relative z-10 transition-opacity duration-150 ease-out",
                !isSelecting &&
                  !selected &&
                  "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within/row:opacity-100 [@media(hover:hover)]:group-hover/row:opacity-100"
              )}
            />
          ) : null}
        </div>

        <div
          className={cn(
            "flex w-8 shrink-0 flex-col items-center justify-center text-center tabular-nums",
            past && "opacity-60"
          )}
        >
          {showDay ? (
            <>
              <span className="font-heading text-lg/none font-semibold tracking-tight">
                {format(event.start, "d")}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {format(event.start, "EEE", { locale: ptBR }).replace(".", "")}
              </span>
            </>
          ) : null}
        </div>

        {/* The rail: one line down the list, a dot in the event's colour. */}
        <div aria-hidden className="relative w-6 shrink-0">
          <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-border" />
          <span
            data-event-tone={event.tone}
            className={cn(
              "absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-4 ring-card",
              canceled
                ? "border border-(--event-accent) bg-card"
                : "bg-(--event-accent)",
              past && "opacity-60"
            )}
          />
        </div>

        <div
          data-event-tone={event.tone}
          className={cn(
            "relative my-1 flex min-w-0 flex-1 items-center gap-3 rounded-lg py-2 pr-2 pl-3 transition-[background-color,opacity] duration-150 ease-out",
            canceled
              ? "bg-muted/60"
              : "bg-(--event-bg) [@media(hover:hover)]:group-hover/row:bg-[color-mix(in_oklch,var(--event-bg),var(--foreground)_4%)]",
            past && !selected && "opacity-60",
            selected && "ring-2 ring-brand/40"
          )}
        >
          <span
            aria-hidden
            className={cn(
              "absolute inset-y-2 left-0 w-[3px] rounded-full",
              canceled ? "bg-muted-foreground/30" : "bg-(--event-accent)"
            )}
          />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Link
              href={calendarHref(event)}
              title={label}
              className={cn(
                "truncate text-sm font-medium outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring/60",
                canceled &&
                  "text-muted-foreground line-through decoration-muted-foreground/50"
              )}
            >
              {label}
            </Link>
            <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground tabular-nums">
              <time dateTime={event.start.toISOString()} className="shrink-0">
                {formatTimeRange(event.start, event.end, event.allDay)}
              </time>
              <EventMeta event={event} />
            </span>
          </div>
          <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
            <EventPills event={event} />
          </div>
        </div>

        {showActions ? (
          <div className="flex w-10 shrink-0 items-center justify-end">
            <span className="relative z-10 inline-flex transition-opacity duration-150 ease-out group-focus-within/row:opacity-100 group-hover/row:opacity-100 has-aria-expanded:opacity-100 [@media(hover:hover)]:opacity-0">
              <CustomerAgendaRowActions
                event={event}
                canUpdate={canUpdate}
                canDelete={canDelete}
                isBusy={isBusy}
                onRestore={onRestore}
                onDelete={onDelete}
              />
            </span>
          </div>
        ) : null}
      </div>
    </RowCollapse>
  )
}

type CustomerAgendaTimelineProps = {
  events: CalendarEvent[]
  now: Date | null
  /** Which rows are collapsing or expanding, from `useRowMotion`. */
  motionOf: (event: CalendarEvent) => RowMotion | undefined
  /** Whether the list runs future → past, so a "now" line belongs in it. */
  showNowLine: boolean
  /** Loaded rows that end in the future have their past still to load. */
  isLastPage: boolean
  selection: Record<string, boolean>
  onSelectionChange: (id: string, selected: boolean) => void
  canUpdate: boolean
  canDelete: boolean
  busyEventIds: ReadonlySet<string>
  onRestore: (event: CalendarEvent) => void
  onDelete: (events: CalendarEvent[]) => void
}

export function CustomerAgendaTimeline({
  events,
  now,
  motionOf,
  showNowLine,
  isLastPage,
  selection,
  onSelectionChange,
  canUpdate,
  canDelete,
  busyEventIds,
  onRestore,
  onDelete,
}: CustomerAgendaTimelineProps) {
  // Before the clock is known (server render), everything groups as future.
  const groups = groupAgendaByMonth(events, now ?? new Date(0), showNowLine)
  const isSelecting = events.some((event) => selection[event.id] === true)
  const showActions = canUpdate || canDelete
  const firstPastIndex = groups.findIndex((group) => group.isPast)

  return (
    <div className="flex flex-col">
      {groups.map((group, groupIndex) => (
        // A group whose events all leave collapses with its header, so nothing
        // jumps when the refetch drops it.
        <RowCollapse
          key={group.key}
          rowId={`group:${group.key}`}
          motion={
            group.events.every((event) => motionOf(event) === "exit")
              ? "exit"
              : undefined
          }
        >
          <section aria-label={group.label}>
            {showNowLine && now && groupIndex === firstPastIndex ? (
              <ol>
                <NowLine now={now} />
              </ol>
            ) : null}
            <h3 className="sticky top-14 z-20 flex h-9 items-center bg-card/90 pl-[4.75rem] text-xs font-medium text-muted-foreground backdrop-blur-sm">
              {group.label}
            </h3>
            <ol className="flex flex-col pb-2">
              {group.events.map((event, index) => {
                const previous = group.events[index - 1]
                const showDay =
                  !previous ||
                  toISODate(previous.start) !== toISODate(event.start)

                return (
                  <TimelineRow
                    key={event.id}
                    event={event}
                    now={now}
                    showDay={showDay}
                    motion={motionOf(event)}
                    selected={selection[event.id] === true}
                    canSelect={canDelete}
                    isSelecting={isSelecting}
                    showActions={showActions}
                    canUpdate={canUpdate}
                    canDelete={canDelete}
                    isBusy={busyEventIds.has(event.id)}
                    onSelectedChange={(selected) =>
                      onSelectionChange(event.id, selected)
                    }
                    onRestore={() => onRestore(event)}
                    onDelete={() => onDelete([event])}
                  />
                )
              })}
            </ol>
          </section>
        </RowCollapse>
      ))}

      {showNowLine &&
      now &&
      isLastPage &&
      groups.length > 0 &&
      firstPastIndex === -1 ? (
        <ol>
          <NowLine now={now} />
        </ol>
      ) : null}
    </div>
  )
}

const SKELETON_TITLE_WIDTHS = ["w-48", "w-36", "w-56", "w-40", "w-44", "w-32"]
const SKELETON_META_WIDTHS = ["w-24", "w-32", "w-20", "w-28", "w-24", "w-36"]

/** Mirrors the timeline: a month header, then rows on the same rail. */
export function CustomerAgendaTimelineSkeleton() {
  return (
    <div className="flex flex-col pb-2" aria-hidden>
      <div className="flex h-9 items-center pl-[4.75rem]">
        <Skeleton className="h-3 w-16" />
      </div>
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="flex items-stretch pr-2 sm:pr-3">
          <div className="w-10 shrink-0" />
          <div className="flex w-8 shrink-0 flex-col items-center justify-center gap-1">
            <Skeleton className="h-4 w-5" />
            <Skeleton className="h-2.5 w-6" />
          </div>
          <div className="relative w-6 shrink-0">
            <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-border" />
          </div>
          <div className="my-1 flex h-[3.25rem] min-w-0 flex-1 flex-col justify-center gap-1.5 rounded-lg bg-muted/50 px-3">
            <Skeleton
              className={cn("h-3.5 max-w-full", SKELETON_TITLE_WIDTHS[index])}
            />
            <Skeleton
              className={cn("h-3 max-w-full", SKELETON_META_WIDTHS[index])}
            />
          </div>
          <div className="w-10 shrink-0" />
        </div>
      ))}
    </div>
  )
}
