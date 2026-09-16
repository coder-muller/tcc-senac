"use client"

import Link from "next/link"
import {
  ArrowUpRightIcon,
  MoreHorizontalIcon,
  RotateCcwIcon,
  TrashIcon,
} from "lucide-react"

import { isEventCanceled, toISODate, type CalendarEvent } from "@/lib/calendar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

type CustomerAgendaRowActionsProps = {
  event: CalendarEvent
  canUpdate: boolean
  canDelete: boolean
  isBusy: boolean
  onRestore: () => void
  onDelete: () => void
}

export function CustomerAgendaRowActions({
  event,
  canUpdate,
  canDelete,
  isBusy,
  onRestore,
  onDelete,
}: CustomerAgendaRowActionsProps) {
  const canceled = isEventCanceled(event)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Ações para ${event.title}`}
            disabled={isBusy}
            className="text-muted-foreground hover:text-foreground"
          />
        }
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuGroup>
          <DropdownMenuItem
            render={<Link href={`/calendar?date=${toISODate(event.start)}`} />}
          >
            <ArrowUpRightIcon />
            Abrir no calendário
          </DropdownMenuItem>
          {canUpdate && canceled ? (
            <DropdownMenuItem onClick={onRestore}>
              <RotateCcwIcon />
              Reativar
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuGroup>

        {canDelete ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={onDelete}>
              <TrashIcon />
              Excluir
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
