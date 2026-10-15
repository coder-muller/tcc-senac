"use client"

import Link from "next/link"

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
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowUpRightIcon,
  MoreHorizontalCircle01Icon,
  DeleteIcon,
  RotateLeft01Icon,
} from "@hugeicons/core-free-icons"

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
        <HugeiconsIcon icon={MoreHorizontalCircle01Icon} strokeWidth={2} />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuGroup>
          <DropdownMenuItem
            render={<Link href={`/calendar?date=${toISODate(event.start)}`} />}
          >
            <HugeiconsIcon icon={ArrowUpRightIcon} strokeWidth={2} />
            Abrir no calendário
          </DropdownMenuItem>
          {canUpdate && canceled ? (
            <DropdownMenuItem onClick={onRestore}>
              <HugeiconsIcon icon={RotateLeft01Icon} strokeWidth={2} />
              Reativar
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuGroup>

        {canDelete ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={onDelete}>
              <HugeiconsIcon icon={DeleteIcon} strokeWidth={2} />
              Excluir
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
