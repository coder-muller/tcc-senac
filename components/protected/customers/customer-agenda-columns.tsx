"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { format, isSameYear } from "date-fns"
import { ptBR } from "date-fns/locale"

import {
  formatTimeRange,
  getEventPaymentState,
  isEventCanceled,
  isEventWaiting,
  type CalendarEvent,
} from "@/lib/calendar"
import { formatBRL } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"

import { CustomerAgendaRowActions } from "./customer-agenda-row-actions"
import { selectColumnDef } from "@/components/protected/list/list-select-column"
import { listTableFeatures } from "@/components/protected/list/list-table-features"

const columnHelper = createColumnHelper<
  typeof listTableFeatures,
  CalendarEvent
>()

// The title takes the widest share; time and status leave first on phones.
export const agendaColumnClassName: Record<string, string> = {
  select: "w-10 pr-0 pl-4",
  event: "min-w-56 md:w-[46%]",
  date: "w-[22%] whitespace-nowrap",
  status: "hidden w-[20%] sm:table-cell",
  actions: "w-14 pr-3 text-right",
}

function StatusPill({
  tone,
  children,
}: {
  tone: "destructive" | "waiting" | "muted"
  children: string
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-full px-2 text-[11px] font-medium whitespace-nowrap",
        tone === "destructive" && "bg-destructive/10 text-destructive",
        tone === "waiting" && "bg-calendar-waiting/10 text-calendar-waiting",
        tone === "muted" && "bg-muted text-muted-foreground"
      )}
    >
      {children}
    </span>
  )
}

function EventStatus({ event }: { event: CalendarEvent }) {
  if (isEventCanceled(event)) {
    return <StatusPill tone="destructive">Cancelado</StatusPill>
  }

  if (isEventWaiting(event)) {
    return <StatusPill tone="waiting">Em espera</StatusPill>
  }

  const paymentState = getEventPaymentState(event)

  if (paymentState === "paid") {
    return <StatusPill tone="muted">Pago</StatusPill>
  }

  if (paymentState === "partial" && event.installments) {
    return (
      <StatusPill tone="muted">
        {`${event.installments.paid}/${event.installments.total} parcelas`}
      </StatusPill>
    )
  }

  return <span className="text-muted-foreground">—</span>
}

function formatEventDay(date: Date) {
  const pattern = isSameYear(date, new Date()) ? "EEE, d MMM" : "d MMM yyyy"

  return format(date, pattern, { locale: ptBR }).replace(".", "")
}

export type CustomerAgendaColumnsProps = {
  canUpdate: boolean
  canDelete: boolean
  busyEventIds: ReadonlySet<string>
  onRestore: (event: CalendarEvent) => void
  onDelete: (events: CalendarEvent[]) => void
}

export function buildCustomerAgendaColumns({
  canUpdate,
  canDelete,
  busyEventIds,
  onRestore,
  onDelete,
}: CustomerAgendaColumnsProps) {
  return columnHelper.columns([
    columnHelper.display(
      selectColumnDef<CalendarEvent>({
        canSelect: canDelete,
        allLabel: "Selecionar todos os eventos da página",
        rowLabel: (event) => `Selecionar ${event.title}`,
      })
    ),
    columnHelper.accessor("title", {
      id: "event",
      header: "Evento",
      cell: ({ row }) => {
        const event = row.original
        const canceled = isEventCanceled(event)
        const amount = event.installments?.totalAmount
        // Events are often titled after the customer, which says nothing on
        // the customer's own page; the description is what tells them apart.
        const label = event.description?.trim() || event.title

        return (
          <div className="flex h-9 min-w-0 items-center gap-3">
            <span
              data-event-tone={event.tone}
              aria-hidden
              className="size-2 shrink-0 rounded-full bg-(--event-accent)"
            />
            <div className="flex min-w-0 flex-col justify-center">
              <span
                className={cn(
                  "truncate font-medium",
                  canceled &&
                    "text-muted-foreground line-through decoration-muted-foreground/50"
                )}
                title={label}
              >
                {label}
              </span>
              {amount && amount !== "0.00" ? (
                <span className="truncate text-xs text-muted-foreground tabular-nums">
                  {formatBRL(amount)}
                </span>
              ) : label !== event.title ? (
                <span className="truncate text-xs text-muted-foreground">
                  {event.title}
                </span>
              ) : null}
            </div>
          </div>
        )
      },
    }),
    columnHelper.accessor("start", {
      id: "date",
      header: "Data",
      cell: ({ row }) => {
        const event = row.original

        return (
          <div className="flex flex-col">
            <time dateTime={event.start.toISOString()} className="tabular-nums">
              {formatEventDay(event.start)}
            </time>
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatTimeRange(event.start, event.end, event.allDay)}
            </span>
          </div>
        )
      },
    }),
    columnHelper.display({
      id: "status",
      header: "Status",
      cell: ({ row }) => <EventStatus event={row.original} />,
    }),
    columnHelper.display({
      id: "actions",
      cell: ({ row }) => {
        const event = row.original

        if (!canUpdate && !canDelete) return null

        return (
          <span className="inline-flex opacity-100 transition-opacity duration-150 group-focus-within/row:opacity-100 group-hover/row:opacity-100 has-aria-expanded:opacity-100 [@media(hover:hover)]:opacity-0">
            <CustomerAgendaRowActions
              event={event}
              canUpdate={canUpdate}
              canDelete={canDelete}
              isBusy={busyEventIds.has(event.id)}
              onRestore={() => onRestore(event)}
              onDelete={() => onDelete([event])}
            />
          </span>
        )
      },
    }),
  ])
}

export function CustomerAgendaSkeletonRows({
  showActions,
}: {
  showActions: boolean
}) {
  return Array.from({ length: 5 }, (_, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell className={agendaColumnClassName.select}>
        <Skeleton className="size-4 rounded-[4px]" />
      </TableCell>
      <TableCell className={agendaColumnClassName.event}>
        <div className="flex items-center gap-3">
          <Skeleton className="size-2 rounded-full" />
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
      </TableCell>
      <TableCell className={agendaColumnClassName.date}>
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3 w-20" />
        </div>
      </TableCell>
      <TableCell className={agendaColumnClassName.status}>
        <Skeleton className="h-5 w-16 rounded-full" />
      </TableCell>
      {showActions ? (
        <TableCell className={agendaColumnClassName.actions} />
      ) : null}
    </TableRow>
  ))
}
