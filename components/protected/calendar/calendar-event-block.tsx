"use client"

import { useState } from "react"
import {
  BanIcon,
  BanknoteIcon,
  ClockIcon,
  PencilIcon,
  TrashIcon,
} from "lucide-react"

import {
  formatTimeRange,
  isEventWaiting,
  type CalendarEvent,
} from "@/lib/calendar"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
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
import { Spinner } from "@/components/ui/spinner"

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
  waitingEnabled: boolean
  isDeleting?: boolean
  isCanceling?: boolean
  isTogglingWaiting?: boolean
  isRemovingPayment?: boolean
  onEdit: (event: CalendarEvent) => void
  onDelete: (event: CalendarEvent) => Promise<void>
  onCancel: (event: CalendarEvent) => Promise<void>
  onToggleWaiting: (event: CalendarEvent, waiting: boolean) => Promise<void>
  onAddPayment: (event: CalendarEvent) => void
  onRemovePayment: (event: CalendarEvent) => Promise<void>
}

export function CalendarEventBlock({
  event,
  variant,
  layout,
  className,
  canUpdate,
  canDelete,
  waitingEnabled,
  isDeleting = false,
  isCanceling = false,
  isTogglingWaiting = false,
  isRemovingPayment = false,
  onEdit,
  onDelete,
  onCancel,
  onToggleWaiting,
  onAddPayment,
  onRemovePayment,
}: CalendarEventBlockProps) {
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [removePaymentOpen, setRemovePaymentOpen] = useState(false)
  const isPaid = Boolean(event.paymentId)
  const timeLabel = formatTimeRange(event.start, event.end, event.allDay)
  const height = layout?.height ?? 0
  const compact = variant === "timed" && height < 24
  const showTime = variant === "timed" && height >= 40
  const showMenu = canUpdate || canDelete
  const waiting = waitingEnabled && isEventWaiting(event)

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
      {waiting ? (
        <span
          aria-hidden
          className="absolute top-1 right-1 size-1.5 rounded-full bg-calendar-waiting"
        />
      ) : null}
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
        {isPaid ? (
          <div className="flex items-center gap-2">
            <BanknoteIcon className="size-3.5 shrink-0" />
            <span>Pago</span>
          </div>
        ) : null}
        {event.description ? (
          <p className="text-sm text-pretty">{event.description}</p>
        ) : null}
      </div>
      {waitingEnabled && canUpdate ? (
        <Button
          type="button"
          size="sm"
          variant={waiting ? "default" : "outline"}
          className="w-full"
          disabled={isTogglingWaiting}
          aria-pressed={waiting}
          onClick={() => {
            void onToggleWaiting(event, !waiting)
          }}
        >
          {isTogglingWaiting ? <Spinner data-icon="inline-start" /> : null}
          {waiting ? "Atendido" : "Aguardando"}
        </Button>
      ) : waiting ? (
        <p className="text-xs font-medium text-calendar-waiting">Aguardando</p>
      ) : null}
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
                  aria-label={`${event.title}, ${timeLabel}${waiting ? ", aguardando" : ""}${isPaid ? ", pago" : ""}`}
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
            {canUpdate && !isPaid ? (
              <>
                <ContextMenuGroup>
                  <ContextMenuItem onClick={() => onAddPayment(event)}>
                    <BanknoteIcon />
                    Adicionar pagamento
                  </ContextMenuItem>
                </ContextMenuGroup>
                <ContextMenuSeparator />
                <ContextMenuGroup>
                  <ContextMenuItem onClick={() => onEdit(event)}>
                    <PencilIcon />
                    Editar
                  </ContextMenuItem>
                </ContextMenuGroup>
                <ContextMenuSeparator />
                <ContextMenuGroup>
                  <ContextMenuItem
                    variant="destructive"
                    disabled={isCanceling}
                    onClick={() => setCancelOpen(true)}
                  >
                    <BanIcon />
                    Cancelar
                  </ContextMenuItem>
                </ContextMenuGroup>
              </>
            ) : null}
            {canUpdate && isPaid ? (
              <ContextMenuGroup>
                <ContextMenuItem
                  variant="destructive"
                  disabled={isRemovingPayment}
                  onClick={() => setRemovePaymentOpen(true)}
                >
                  {isRemovingPayment ? <Spinner /> : <BanknoteIcon />}
                  Remover pagamento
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
            aria-label={`${event.title}, ${timeLabel}${waiting ? ", aguardando" : ""}${isPaid ? ", pago" : ""}`}
            className={triggerClassName}
            style={triggerStyle}
          >
            {blockBody}
          </PopoverTrigger>
          {popoverContent}
        </Popover>
      )}
      {canUpdate && !isPaid ? (
        <CustomAlertDialog
          open={cancelOpen}
          onOpenChange={setCancelOpen}
          title="Cancelar este evento?"
          description={
            <>
              <span className="font-medium text-foreground">{event.title}</span>{" "}
              sai do calendário
              {event.customerId ? " e permanece na agenda do cliente" : ""}.
            </>
          }
          confirmLabel="Cancelar evento"
          cancelLabel="Voltar"
          isPending={isCanceling}
          pendingLabel="Cancelando..."
          onConfirm={() => {
            void (async () => {
              try {
                await onCancel(event)
                setCancelOpen(false)
              } catch {
                // Keep the dialog open so the user can retry.
              }
            })()
          }}
        />
      ) : null}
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
              {isPaid ? " O pagamento lançado também será excluído." : null}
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
      {canUpdate && isPaid ? (
        <CustomAlertDialog
          open={removePaymentOpen}
          onOpenChange={setRemovePaymentOpen}
          title="Remover pagamento?"
          description={
            <>
              Essa ação remove o lançamento financeiro vinculado a{" "}
              <span className="font-medium text-foreground">{event.title}</span>
              .
            </>
          }
          confirmLabel="Remover pagamento"
          cancelLabel="Voltar"
          isPending={isRemovingPayment}
          pendingLabel="Removendo..."
          onConfirm={() => {
            void (async () => {
              try {
                await onRemovePayment(event)
                setRemovePaymentOpen(false)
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
