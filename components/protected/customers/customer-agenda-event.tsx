"use client"

import { useState } from "react"
import Link from "next/link"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { MoreHorizontalIcon, RotateCcwIcon, TrashIcon } from "lucide-react"

import {
  formatTimeRange,
  isEventCanceled,
  isEventWaiting,
  toISODate,
  type CalendarEvent,
} from "@/lib/calendar"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Spinner } from "@/components/ui/spinner"

type CustomerAgendaEventProps = {
  event: CalendarEvent
  canUpdate: boolean
  canDelete: boolean
  isRestoring: boolean
  isDeleting: boolean
  onRestore: (eventId: string) => Promise<void>
  onDelete: (eventId: string) => Promise<void>
}

function AgendaEventMeta({ event }: { event: CalendarEvent }) {
  const dayLabel = format(event.start, "d")
  const monthLabel = format(event.start, "MMM", { locale: ptBR }).replace(
    ".",
    ""
  )

  return (
    <time
      dateTime={event.start.toISOString()}
      className="flex w-9 shrink-0 flex-col items-center leading-none select-none"
    >
      <span className="text-sm font-semibold tabular-nums">{dayLabel}</span>
      <span className="mt-0.5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
        {monthLabel}
      </span>
    </time>
  )
}

export function CustomerAgendaEvent({
  event,
  canUpdate,
  canDelete,
  isRestoring,
  isDeleting,
  onRestore,
  onDelete,
}: CustomerAgendaEventProps) {
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const waiting = isEventWaiting(event)
  const canceled = isEventCanceled(event)
  const label = event.description?.trim() || event.title
  const showActions = canceled && (canUpdate || canDelete)

  const rowClassName =
    "-mx-2 flex min-h-11 items-center gap-3 rounded-md px-2 py-1.5 transition-colors duration-150 ease-out-strong outline-none"

  const body = (
    <>
      <AgendaEventMeta event={event} />
      <span
        data-event-tone={event.tone}
        className="size-1.5 shrink-0 rounded-full bg-(--event-accent)"
        aria-hidden
      />
      <span
        className={cn(
          "min-w-0 flex-1 truncate text-sm",
          canceled && "text-muted-foreground"
        )}
        title={label}
      >
        {label}
      </span>
      {canceled ? (
        <span className="shrink-0 rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-destructive">
          Cancelado
        </span>
      ) : waiting ? (
        <span className="shrink-0 rounded-full bg-calendar-waiting/10 px-2 py-0.5 text-[11px] font-medium text-calendar-waiting">
          Em espera
        </span>
      ) : null}
      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
        {formatTimeRange(event.start, event.end, event.allDay)}
      </span>
    </>
  )

  if (!canceled) {
    return (
      <Link
        href={`/calendar?date=${toISODate(event.start)}`}
        className={cn(
          rowClassName,
          "hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        )}
      >
        {body}
      </Link>
    )
  }

  return (
    <>
      <div
        className={cn(
          "group/row",
          rowClassName,
          showActions && "hover:bg-muted/60"
        )}
      >
        {body}
        {showActions ? (
          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Ações para ${event.title}`}
                  className={cn(
                    "text-muted-foreground transition-opacity duration-150",
                    menuOpen
                      ? "opacity-100"
                      : "md:pointer-events-none md:opacity-0 md:group-hover/row:pointer-events-auto md:group-hover/row:opacity-100 md:focus-visible:pointer-events-auto md:focus-visible:opacity-100"
                  )}
                >
                  <MoreHorizontalIcon />
                </Button>
              }
            />
            <DropdownMenuContent align="end">
              {canUpdate ? (
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    disabled={isRestoring}
                    onClick={() => {
                      void onRestore(event.id)
                    }}
                  >
                    {isRestoring ? <Spinner /> : <RotateCcwIcon />}
                    {isRestoring ? "Reativando..." : "Reativar"}
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              ) : null}
              {canUpdate && canDelete ? <DropdownMenuSeparator /> : null}
              {canDelete ? (
                <DropdownMenuItem
                  variant="destructive"
                  disabled={isDeleting}
                  onClick={() => setDeleteOpen(true)}
                >
                  {isDeleting ? <Spinner /> : <TrashIcon />}
                  {isDeleting ? "Excluindo..." : "Excluir"}
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      {canDelete ? (
        <CustomAlertDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="Excluir evento?"
          description={
            <>
              Essa ação remove{" "}
              <span className="font-medium text-foreground">{event.title}</span>{" "}
              do histórico de forma permanente.
            </>
          }
          confirmLabel="Excluir evento"
          isPending={isDeleting}
          pendingLabel="Excluindo..."
          onConfirm={() => {
            void (async () => {
              try {
                await onDelete(event.id)
                setDeleteOpen(false)
              } catch {
                // Keep the dialog open so the user can retry.
              }
            })()
          }}
        />
      ) : null}
    </>
  )
}
