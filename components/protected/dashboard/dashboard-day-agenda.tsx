"use client"

import Link from "next/link"

import { formatNowLabel, toISODate, type CalendarEvent } from "@/lib/calendar"
import { formatEventCount } from "@/lib/customers/agenda"
import {
  dayAgendaIsEmpty,
  type DayAgendaSections,
} from "@/lib/dashboard/agenda"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

import {
  collapsiblePanelClassName,
  collapsibleTriggerClassName,
} from "./dashboard-collapsible"
import { DashboardEventRow } from "./dashboard-event-row"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowDown01Icon,
  Add01Icon,
  Calendar03Icon,
} from "@hugeicons/core-free-icons"

type EventRowHandlers = {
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

type DashboardDayAgendaProps = {
  title: string
  focusedDate: Date
  now: Date
  sections: DayAgendaSections
  canCreate: boolean
  isToday: boolean
  onCreate: () => void
} & EventRowHandlers

function SectionLabel({ children }: { children: string }) {
  return (
    <p className="px-2 pt-4 pb-1 text-xs font-medium text-muted-foreground first:pt-0">
      {children}
    </p>
  )
}

function EventList({
  events,
  now,
  dimmed,
  live,
  handlers,
}: {
  events: CalendarEvent[]
  now: Date
  dimmed?: boolean
  live?: boolean
  handlers: EventRowHandlers
}) {
  return (
    <ul className="flex flex-col">
      {events.map((event) => (
        <li key={event.id}>
          <DashboardEventRow
            event={event}
            now={now}
            dimmed={dimmed}
            live={live}
            canUpdate={handlers.canUpdate}
            canDelete={handlers.canDelete}
            waitingEnabled={handlers.waitingEnabled}
            confirmationsEnabled={handlers.confirmationsEnabled}
            isDeleting={handlers.deletingEventId === event.id}
            isCanceling={handlers.cancelingEventId === event.id}
            isTogglingWaiting={handlers.waitingEventId === event.id}
            isTogglingConfirmed={handlers.confirmingEventId === event.id}
            isRemovingPayment={handlers.removingPaymentEventId === event.id}
            isRemovingInstallments={
              handlers.removingInstallmentsEventId === event.id
            }
            isDeletingSeries={handlers.deletingSeriesId === event.id}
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
        </li>
      ))}
    </ul>
  )
}

function PastEventsCollapsible({
  events,
  now,
  defaultOpen,
  handlers,
}: {
  events: CalendarEvent[]
  now: Date
  defaultOpen: boolean
  handlers: EventRowHandlers
}) {
  const countLabel = formatEventCount(events.length)

  return (
    <Collapsible defaultOpen={defaultOpen} className="group/collapsible pt-4">
      <CollapsibleTrigger className={collapsibleTriggerClassName}>
        <span className="text-xs font-medium text-muted-foreground">
          Já passou
        </span>
        <span className="ml-auto flex items-center gap-2">
          <span className="text-xs text-muted-foreground tabular-nums">
            {countLabel}
          </span>
          <HugeiconsIcon
            icon={ArrowDown01Icon}
            strokeWidth={2}
            aria-hidden
            className="size-4 text-muted-foreground transition-transform duration-200 ease-out-strong group-data-open/collapsible:rotate-180 motion-reduce:transition-none"
          />
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent className={collapsiblePanelClassName}>
        <EventList events={events} now={now} dimmed handlers={handlers} />
      </CollapsibleContent>
    </Collapsible>
  )
}

export function DashboardDayAgenda({
  title,
  focusedDate,
  now,
  sections,
  canCreate,
  isToday,
  onCreate,
  ...handlers
}: DashboardDayAgendaProps) {
  const empty = dayAgendaIsEmpty(sections)
  const showNowLine =
    sections.nowAware &&
    sections.happening.length > 0 &&
    sections.upcoming.length > 0
  const pastDefaultOpen =
    sections.waiting.length === 0 &&
    sections.happening.length === 0 &&
    sections.upcoming.length === 0

  return (
    <section aria-labelledby="dashboard-day-title" className="flex flex-col">
      <div className="mb-3 flex items-baseline justify-between gap-3 px-2">
        <h2
          id="dashboard-day-title"
          className="font-heading text-lg font-semibold tracking-tight"
        >
          {title}
        </h2>
        <Link
          href={`/calendar?view=day&date=${toISODate(focusedDate)}`}
          className="shrink-0 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:text-foreground focus-visible:underline"
        >
          Abrir no calendário
        </Link>
      </div>

      {empty ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HugeiconsIcon icon={Calendar03Icon} strokeWidth={2} />
            </EmptyMedia>
            <EmptyTitle>
              {isToday ? "Nada para hoje" : "Nenhum evento neste dia"}
            </EmptyTitle>
            <EmptyDescription>
              {isToday
                ? "Quando houver sessões ou reuniões, elas aparecem aqui."
                : "Marque um evento neste dia ou volte para hoje na faixa da semana."}
            </EmptyDescription>
          </EmptyHeader>
          {canCreate ? (
            <EmptyContent>
              <Button type="button" onClick={onCreate} aria-keyshortcuts="n">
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
      ) : (
        <div>
          {sections.allDay.length > 0 ? (
            <>
              <SectionLabel>O dia todo</SectionLabel>
              <EventList
                events={sections.allDay}
                now={now}
                handlers={handlers}
              />
            </>
          ) : null}

          {sections.waiting.length > 0 ? (
            <>
              <SectionLabel>Em espera</SectionLabel>
              <EventList
                events={sections.waiting}
                now={now}
                handlers={handlers}
              />
            </>
          ) : null}

          {sections.nowAware ? (
            <>
              {sections.happening.length > 0 ? (
                <>
                  <SectionLabel>Acontecendo</SectionLabel>
                  <EventList
                    events={sections.happening}
                    now={now}
                    live
                    handlers={handlers}
                  />
                </>
              ) : null}

              {showNowLine ? (
                <div
                  role="separator"
                  aria-label={`Agora, ${formatNowLabel(now)}`}
                  className="flex items-center gap-2 px-2 py-3"
                >
                  <span className="font-mono text-[10px] font-medium text-calendar-now tabular-nums">
                    {formatNowLabel(now)}
                  </span>
                  <span className="size-1.5 shrink-0 rounded-full bg-calendar-now" />
                  <span className="h-px min-w-0 flex-1 bg-calendar-now" />
                </div>
              ) : null}

              {sections.upcoming.length > 0 ? (
                <>
                  <SectionLabel>Em seguida</SectionLabel>
                  <EventList
                    events={sections.upcoming}
                    now={now}
                    handlers={handlers}
                  />
                </>
              ) : null}

              {sections.past.length > 0 ? (
                <PastEventsCollapsible
                  events={sections.past}
                  now={now}
                  defaultOpen={pastDefaultOpen}
                  handlers={handlers}
                />
              ) : null}
            </>
          ) : (
            <EventList events={sections.timed} now={now} handlers={handlers} />
          )}
        </div>
      )}
    </section>
  )
}
