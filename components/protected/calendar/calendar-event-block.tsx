"use client"

import { useState } from "react"
import { ClockIcon, PencilIcon, TrashIcon } from "lucide-react"

import { formatTimeRange, type CalendarEvent } from "@/lib/calendar"
import { cn } from "@/lib/utils"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"

type TimedLayout = {
  top: number
  height: number
  left: number
  width: number
  zIndex: number
}

type CalendarEventBlockProps = {
  event: CalendarEvent
  variant: "timed" | "all-day" | "month"
  layout?: TimedLayout
  className?: string
  canUpdate: boolean
  canDelete: boolean
  isDeleting?: boolean
  onEdit: (event: CalendarEvent) => void
  onDelete: (event: CalendarEvent) => Promise<void>
}

export function CalendarEventBlock({
  event,
  variant,
  layout,
  className,
  canUpdate,
  canDelete,
  isDeleting = false,
  onEdit,
  onDelete,
}: CalendarEventBlockProps) {
  const [deleteOpen, setDeleteOpen] = useState(false)
  const timeLabel = formatTimeRange(event.start, event.end, event.allDay)
  const height = layout?.height ?? 0
  const compact = variant === "timed" && height < 24
  const showTime = variant === "timed" && height >= 40
  const showMenu = canUpdate || canDelete

  const triggerClassName = cn(
    "relative isolate cursor-pointer overflow-hidden rounded-md text-left outline-none",
    "bg-(--event-bg) text-(--event-fg)",
    "transition-[filter] duration-150 ease-out",
    "hover:brightness-[0.97]",
    "focus-visible:ring-2 focus-visible:ring-ring/50",
    variant === "timed" && "absolute",
    variant === "all-day" && "h-[22px] min-w-0",
    variant === "month" && "h-5 w-full min-w-0",
    className
  )
  const triggerStyle =
    variant === "timed" && layout
      ? {
          top: layout.top,
          height: layout.height,
          left: `calc(${layout.left * 100}% + 3px)`,
          width: `calc(${layout.width * 100}% - 5px)`,
          zIndex: layout.zIndex,
        }
      : undefined

  const blockBody = (
    <>
      <span className="absolute inset-y-0 left-0 w-0.5 rounded-l-md bg-(--event-accent)" />
      <span
        className={cn(
          "flex h-full min-w-0 flex-col overflow-hidden pr-1.5 pl-2",
          compact
            ? "justify-center"
            : variant === "timed"
              ? "justify-start gap-0.5 pt-1"
              : "justify-center"
        )}
      >
        <span
          className={cn(
            "truncate font-medium",
            compact
              ? "text-[10px] leading-none"
              : variant === "timed"
                ? "text-xs leading-tight"
                : "text-[11px] leading-none"
          )}
        >
          {event.title}
        </span>
        {showTime ? (
          <span className="truncate text-[10px] leading-tight opacity-70">
            {timeLabel}
          </span>
        ) : null}
      </span>
    </>
  )

  const popoverContent = (
    <PopoverContent
      align="start"
      side="right"
      className="w-64 gap-3 p-3 duration-150"
    >
      <PopoverHeader>
        <PopoverTitle className="font-heading text-base leading-tight font-semibold">
          {event.title}
        </PopoverTitle>
      </PopoverHeader>
      <div className="flex flex-col gap-2 text-sm text-muted-foreground">
        <div className="flex items-start gap-2">
          <ClockIcon className="mt-0.5 size-3.5 shrink-0" />
          <span>{timeLabel}</span>
        </div>
        {event.description ? (
          <p className="text-sm text-pretty">{event.description}</p>
        ) : null}
      </div>
    </PopoverContent>
  )

  return (
    <>
      {showMenu ? (
        <ContextMenu>
          <Popover>
            <ContextMenuTrigger
              render={
                <PopoverTrigger
                  data-event-tone={event.tone}
                  aria-label={`${event.title}, ${timeLabel}`}
                  className={triggerClassName}
                  style={triggerStyle}
                />
              }
            >
              {blockBody}
            </ContextMenuTrigger>
            {popoverContent}
          </Popover>
          <ContextMenuContent>
            {canUpdate ? (
              <ContextMenuGroup>
                <ContextMenuItem onClick={() => onEdit(event)}>
                  <PencilIcon />
                  Editar
                </ContextMenuItem>
              </ContextMenuGroup>
            ) : null}
            {canUpdate && canDelete ? <ContextMenuSeparator /> : null}
            {canDelete ? (
              <ContextMenuGroup>
                <ContextMenuItem
                  variant="destructive"
                  disabled={isDeleting}
                  onClick={() => setDeleteOpen(true)}
                >
                  <TrashIcon />
                  Excluir
                </ContextMenuItem>
              </ContextMenuGroup>
            ) : null}
          </ContextMenuContent>
        </ContextMenu>
      ) : (
        <Popover>
          <PopoverTrigger
            data-event-tone={event.tone}
            aria-label={`${event.title}, ${timeLabel}`}
            className={triggerClassName}
            style={triggerStyle}
          >
            {blockBody}
          </PopoverTrigger>
          {popoverContent}
        </Popover>
      )}
      {canDelete ? (
        <CustomAlertDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="Excluir evento?"
          description={
            <>
              Essa ação remove{" "}
              <span className="font-medium text-foreground">{event.title}</span>{" "}
              do calendário.
            </>
          }
          confirmLabel="Excluir evento"
          isPending={isDeleting}
          pendingLabel="Excluindo..."
          onConfirm={() => {
            void (async () => {
              try {
                await onDelete(event)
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
