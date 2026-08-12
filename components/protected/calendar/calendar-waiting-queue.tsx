"use client"

import { useState } from "react"

import {
  formatTimeRange,
  formatWaitingWait,
  isEventWaiting,
  type CalendarEvent,
} from "@/lib/calendar"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

const MAX_VISIBLE_CARDS = 3

type CalendarWaitingQueueProps = {
  events: CalendarEvent[]
  now: Date | null
  canUpdate: boolean
  waitingEventId: string | null
  onToggleWaiting: (event: CalendarEvent, waiting: boolean) => Promise<void>
}

export function CalendarWaitingQueue({
  events,
  now,
  canUpdate,
  waitingEventId,
  onToggleWaiting,
}: CalendarWaitingQueueProps) {
  const [expanded, setExpanded] = useState(false)
  const waitingEvents = events
    .filter(isEventWaiting)
    .slice()
    .sort((left, right) => {
      const leftAt = left.waitingAt?.getTime() ?? 0
      const rightAt = right.waitingAt?.getTime() ?? 0

      return leftAt - rightAt
    })

  if (waitingEvents.length === 0) {
    return null
  }

  const hiddenCount = waitingEvents.length - MAX_VISIBLE_CARDS
  const isExpanded = expanded && hiddenCount > 0
  const visibleEvents = isExpanded
    ? waitingEvents
    : waitingEvents.slice(0, MAX_VISIBLE_CARDS)

  return (
    <div
      aria-live="polite"
      aria-label="Clientes aguardando"
      className="pointer-events-none absolute top-3 right-3 z-30 flex w-72 max-w-[calc(100%-1.5rem)] flex-col gap-2"
    >
      <div
        className={cn(
          "flex flex-col gap-2",
          isExpanded && "max-h-[min(24rem,50vh)] overflow-y-auto"
        )}
      >
        {visibleEvents.map((event, index) => (
          <WaitingCard
            key={event.id}
            event={event}
            now={now}
            canUpdate={canUpdate}
            isPending={waitingEventId === event.id}
            index={index}
            onAttend={() => onToggleWaiting(event, false)}
          />
        ))}
      </div>
      {hiddenCount > 0 && !isExpanded ? (
        <button
          type="button"
          className="pointer-events-auto rounded-md border border-calendar-waiting/35 bg-background px-3 py-2 text-left text-sm font-medium text-foreground shadow-sm transition-colors duration-150 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
          onClick={() => setExpanded(true)}
        >
          +{hiddenCount} aguardando
        </button>
      ) : null}
    </div>
  )
}

function WaitingCard({
  event,
  now,
  canUpdate,
  isPending,
  index,
  onAttend,
}: {
  event: CalendarEvent
  now: Date | null
  canUpdate: boolean
  isPending: boolean
  index: number
  onAttend: () => Promise<void>
}) {
  const timeLabel = formatTimeRange(event.start, event.end, event.allDay)
  const waitLabel =
    event.waitingAt && now ? formatWaitingWait(event.waitingAt, now) : null

  return (
    <div
      className="pointer-events-auto flex animate-in flex-col gap-2 rounded-md border border-calendar-waiting/40 bg-[color-mix(in_oklch,var(--calendar-waiting)_14%,var(--background))] p-3 shadow-sm duration-150 fade-in slide-in-from-right-2 motion-reduce:animate-none"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="flex items-start gap-2">
        <span
          aria-hidden
          className="mt-1.5 size-1.5 shrink-0 rounded-full bg-calendar-waiting"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-sm font-semibold tracking-tight">
            {event.title}
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {timeLabel}
            {waitLabel ? ` · ${waitLabel}` : null}
          </p>
        </div>
      </div>
      {canUpdate ? (
        <Button
          type="button"
          size="sm"
          className="w-full"
          disabled={isPending}
          onClick={() => {
            void onAttend()
          }}
        >
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          Atendido
        </Button>
      ) : null}
    </div>
  )
}
