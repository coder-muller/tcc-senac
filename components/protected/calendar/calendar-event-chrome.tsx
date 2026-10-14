"use client"

import React, { useState, type CSSProperties, type ReactNode } from "react"
import Link from "next/link"
import { format } from "date-fns"

import {
  formatSessionPosition,
  formatTimeRange,
  getEventPaymentState,
  isEventConfirmed,
  isEventWaiting,
  type CalendarEvent,
} from "@/lib/calendar"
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
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Tick02Icon,
  Clock01Icon,
  EditIcon,
  DeleteIcon,
  UserIcon,
  Cash01Icon,
  Layers01Icon,
  UnavailableIcon,
} from "@hugeicons/core-free-icons"

export type CalendarEventChromeProps = {
  event: CalendarEvent
  canUpdate: boolean
  canDelete: boolean
  waitingEnabled: boolean
  confirmationsEnabled: boolean
  isDeleting?: boolean
  isCanceling?: boolean
  isTogglingWaiting?: boolean
  isTogglingConfirmed?: boolean
  isRemovingPayment?: boolean
  isRemovingInstallments?: boolean
  isDeletingSeries?: boolean
  triggerClassName?: string
  triggerStyle?: CSSProperties
  popoverSide?: "top" | "right" | "bottom" | "left"
  /**
   * "popover" floats the detail in its own card. "inline" leaves the detail to
   * the caller - the timeline expands the block itself, so the information
   * grows out of the thing that was clicked instead of beside it.
   */
  disclosure?: "popover" | "inline"
  expanded?: boolean
  onToggle?: () => void
  children: ReactNode
  onEdit: (event: CalendarEvent) => void
  onDelete: (event: CalendarEvent) => Promise<void>
  onCancel: (event: CalendarEvent) => Promise<void>
  onToggleWaiting: (event: CalendarEvent, waiting: boolean) => Promise<void>
  onToggleConfirmed: (event: CalendarEvent, confirmed: boolean) => Promise<void>
  onAddPayment: (event: CalendarEvent) => void
  onRemovePayment: (event: CalendarEvent) => Promise<void>
  onRemoveInstallments: (event: CalendarEvent) => Promise<void>
  /** Removes every session of the event's package. */
  onDeleteSeries: (event: CalendarEvent) => Promise<void>
}

export function CalendarEventChrome({
  event,
  canUpdate,
  canDelete,
  waitingEnabled,
  confirmationsEnabled,
  isDeleting = false,
  isCanceling = false,
  isTogglingWaiting = false,
  isTogglingConfirmed = false,
  isRemovingPayment = false,
  isRemovingInstallments = false,
  isDeletingSeries = false,
  triggerClassName,
  triggerStyle,
  popoverSide = "right",
  disclosure = "popover",
  expanded = false,
  onToggle,
  children,
  onEdit,
  onDelete,
  onCancel,
  onToggleWaiting,
  onToggleConfirmed,
  onAddPayment,
  onRemovePayment,
  onRemoveInstallments,
  onDeleteSeries,
}: CalendarEventChromeProps) {
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteSeriesOpen, setDeleteSeriesOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [removePaymentOpen, setRemovePaymentOpen] = useState(false)
  const [removeInstallmentsOpen, setRemoveInstallmentsOpen] = useState(false)
  const paymentState = getEventPaymentState(event)
  const installments = event.installments
  const isPaid = paymentState === "paid"
  const isPartial = paymentState === "partial"
  const hasInstallments = installments !== undefined
  const series = event.series
  const isSession = series !== undefined
  // A session of a package stays owed after it is canceled, so canceling
  // never waits on the money the way it does for a loose event.
  const canCancel = canUpdate && (isSession || (!isPaid && !hasInstallments))
  /** A plan with money already in cannot be dropped from the calendar. */
  const canRemoveInstallments = hasInstallments && installments.paid === 0
  const timeLabel = formatTimeRange(event.start, event.end, event.allDay)
  const showMenu = canUpdate || canDelete
  const waiting = waitingEnabled && isEventWaiting(event)
  const confirmed = isEventConfirmed(event)
  // Confirming needs someone to confirm with, and a canceled event is not
  // waiting on an answer.
  const canConfirm =
    confirmationsEnabled &&
    canUpdate &&
    Boolean(event.customerId) &&
    !event.canceledAt
  const installmentsLabel = installments
    ? `${installments.paid}/${installments.total} pagas`
    : null
  const ariaLabel = series
    ? `${event.title}, ${timeLabel}${waiting ? ", aguardando" : ""}, ${formatSessionPosition(series.number, series.total).toLowerCase()}, ${isPaid ? "paga" : "em aberto"}`
    : `${event.title}, ${timeLabel}${waiting ? ", aguardando" : ""}${isPaid ? ", pago" : ""}${isPartial && installmentsLabel ? `, parcelado, ${installmentsLabel}` : ""}`

  const popoverContent = (
    <PopoverContent
      align="start"
      side={popoverSide}
      className="w-64 gap-3 p-3 duration-150"
    >
      <PopoverHeader>
        <PopoverTitle className="font-heading text-base leading-tight font-semibold">
          {event.title}
        </PopoverTitle>
      </PopoverHeader>
      <div className="flex flex-col gap-2 text-sm text-muted-foreground">
        <div className="flex items-start gap-2">
          <HugeiconsIcon
            icon={Clock01Icon}
            strokeWidth={2}
            className="mt-0.5 size-3.5 shrink-0"
          />
          <span>{timeLabel}</span>
        </div>
        {event.customer ? (
          event.customerId ? (
            <Link
              href={`/customers/${event.customerId}/agenda`}
              className="flex items-center gap-2 text-foreground outline-none hover:underline focus-visible:underline"
            >
              <HugeiconsIcon
                icon={UserIcon}
                strokeWidth={2}
                className="size-3.5 shrink-0 text-muted-foreground"
              />
              <span className="min-w-0 truncate">{event.customer}</span>
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <HugeiconsIcon
                icon={UserIcon}
                strokeWidth={2}
                className="size-3.5 shrink-0"
              />
              <span className="min-w-0 truncate">{event.customer}</span>
            </div>
          )
        ) : null}
        {series ? (
          <div className="flex items-center gap-2">
            <HugeiconsIcon
              icon={Layers01Icon}
              strokeWidth={2}
              className="size-3.5 shrink-0"
            />
            <span className="tabular-nums">
              {formatSessionPosition(series.number, series.total)}
              {" · "}
              {isPaid ? "Paga" : "Em aberto"}
            </span>
          </div>
        ) : null}
        {!series && (isPaid || isPartial) ? (
          <div className="flex items-center gap-2">
            <HugeiconsIcon
              icon={Cash01Icon}
              strokeWidth={2}
              className="size-3.5 shrink-0"
            />
            {installments ? (
              <span className="tabular-nums">{installmentsLabel}</span>
            ) : (
              <span>Pago</span>
            )}
          </div>
        ) : null}
        {confirmationsEnabled && confirmed && event.confirmedAt ? (
          <div className="flex items-center gap-2">
            <HugeiconsIcon
              icon={Tick02Icon}
              strokeWidth={2}
              className="size-3.5 shrink-0"
            />
            <span>
              {event.confirmedBy === "organization"
                ? "Confirmado por você"
                : "Confirmado pelo cliente"}
              {" · "}
              {format(event.confirmedAt, "dd/MM 'às' HH:mm")}
            </span>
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

  const inline = disclosure === "inline"

  const triggerBase = {
    "data-event-tone": event.tone,
    "aria-label": ariaLabel,
    className: triggerClassName,
    style: triggerStyle,
  }

  /**
   * Closed, the block is a button: its whole job is to open. Open, it holds a
   * link and a toggle, and a button cannot contain either - so it steps back
   * to a group and lets the real controls inside take the focus.
   */
  const inlineTriggerProps = expanded
    ? {
        ...triggerBase,
        role: "group",
        "aria-expanded": true,
        onClick: onToggle,
      }
    : {
        ...triggerBase,
        role: "button",
        tabIndex: 0,
        "aria-expanded": false,
        onClick: onToggle,
        onKeyDown: (keyEvent: React.KeyboardEvent<HTMLDivElement>) => {
          if (keyEvent.key !== "Enter" && keyEvent.key !== " ") return

          keyEvent.preventDefault()
          onToggle?.()
        },
      }

  const surface = inline ? (
    showMenu ? (
      <ContextMenuTrigger render={<div {...inlineTriggerProps} />}>
        {children}
      </ContextMenuTrigger>
    ) : (
      <div {...inlineTriggerProps}>{children}</div>
    )
  ) : (
    <Popover>
      {showMenu ? (
        <ContextMenuTrigger render={<PopoverTrigger {...triggerBase} />}>
          {children}
        </ContextMenuTrigger>
      ) : (
        <PopoverTrigger {...triggerBase}>{children}</PopoverTrigger>
      )}
      {popoverContent}
    </Popover>
  )

  return (
    <>
      {showMenu ? (
        <ContextMenu>
          {surface}
          <ContextMenuContent>
            {canConfirm ? (
              <>
                <ContextMenuGroup>
                  <ContextMenuItem
                    disabled={isTogglingConfirmed}
                    onClick={() => {
                      void onToggleConfirmed(event, !confirmed)
                    }}
                  >
                    {isTogglingConfirmed ? (
                      <Spinner />
                    ) : (
                      <HugeiconsIcon icon={Tick02Icon} strokeWidth={2} />
                    )}
                    {confirmed ? "Desfazer confirmação" : "Confirmar"}
                  </ContextMenuItem>
                </ContextMenuGroup>
                <ContextMenuSeparator />
              </>
            ) : null}
            {canUpdate && !isPaid && !hasInstallments ? (
              <>
                <ContextMenuGroup>
                  <ContextMenuItem onClick={() => onAddPayment(event)}>
                    <HugeiconsIcon icon={Cash01Icon} strokeWidth={2} />
                    Adicionar pagamento
                  </ContextMenuItem>
                </ContextMenuGroup>
                <ContextMenuSeparator />
              </>
            ) : null}
            {canUpdate ? (
              <ContextMenuGroup>
                <ContextMenuItem onClick={() => onEdit(event)}>
                  <HugeiconsIcon icon={EditIcon} strokeWidth={2} />
                  Editar
                </ContextMenuItem>
              </ContextMenuGroup>
            ) : null}
            {canCancel ? (
              <>
                <ContextMenuSeparator />
                <ContextMenuGroup>
                  <ContextMenuItem
                    variant="destructive"
                    disabled={isCanceling}
                    onClick={() => setCancelOpen(true)}
                  >
                    <HugeiconsIcon icon={UnavailableIcon} strokeWidth={2} />
                    Cancelar
                  </ContextMenuItem>
                </ContextMenuGroup>
              </>
            ) : null}
            {canUpdate && hasInstallments && !isSession ? (
              <ContextMenuGroup>
                <ContextMenuItem
                  variant="destructive"
                  disabled={isRemovingInstallments || !canRemoveInstallments}
                  onClick={() => setRemoveInstallmentsOpen(true)}
                >
                  {isRemovingInstallments ? (
                    <Spinner />
                  ) : (
                    <HugeiconsIcon icon={Cash01Icon} strokeWidth={2} />
                  )}
                  Remover parcelamento
                </ContextMenuItem>
              </ContextMenuGroup>
            ) : null}
            {canUpdate && isPaid && !hasInstallments ? (
              <ContextMenuGroup>
                <ContextMenuItem
                  variant="destructive"
                  disabled={isRemovingPayment}
                  onClick={() => setRemovePaymentOpen(true)}
                >
                  {isRemovingPayment ? (
                    <Spinner />
                  ) : (
                    <HugeiconsIcon icon={Cash01Icon} strokeWidth={2} />
                  )}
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
                  {isDeleting ? (
                    <Spinner />
                  ) : (
                    <HugeiconsIcon icon={DeleteIcon} strokeWidth={2} />
                  )}
                  Excluir
                </ContextMenuItem>
                {series ? (
                  <ContextMenuItem
                    variant="destructive"
                    disabled={isDeletingSeries}
                    onClick={() => setDeleteSeriesOpen(true)}
                  >
                    {isDeletingSeries ? (
                      <Spinner />
                    ) : (
                      <HugeiconsIcon icon={Layers01Icon} strokeWidth={2} />
                    )}
                    Excluir pacote ({series.total})
                  </ContextMenuItem>
                ) : null}
              </ContextMenuGroup>
            ) : null}
          </ContextMenuContent>
        </ContextMenu>
      ) : (
        surface
      )}
      {canCancel ? (
        <CustomAlertDialog
          open={cancelOpen}
          onOpenChange={setCancelOpen}
          title="Cancelar este evento?"
          description={
            <>
              <span className="font-medium text-foreground">{event.title}</span>{" "}
              sai do calendário
              {event.customerId ? " e permanece na agenda do cliente" : ""}.
              {isSession && !isPaid
                ? " A sessão continua devida até ser paga ou excluída da aba Pagamentos."
                : ""}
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
          title={isSession ? "Excluir esta sessão?" : "Excluir evento?"}
          description={
            <>
              Essa ação remove{" "}
              <span className="font-medium text-foreground">{event.title}</span>{" "}
              do calendário.
              {isSession
                ? " As demais sessões do pacote serão renumeradas. Uma sessão paga não pode ser excluída."
                : isPaid
                  ? " O pagamento lançado também será excluído."
                  : null}
            </>
          }
          confirmLabel={isSession ? "Excluir sessão" : "Excluir evento"}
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
      {canDelete && series ? (
        <CustomAlertDialog
          open={deleteSeriesOpen}
          onOpenChange={setDeleteSeriesOpen}
          title="Excluir o pacote inteiro?"
          description={
            <>
              Essa ação remove as {series.total} sessões do pacote de{" "}
              <span className="font-medium text-foreground">{event.title}</span>
              . Um pacote com sessão paga não pode ser excluído.
            </>
          }
          confirmLabel="Excluir pacote"
          isPending={isDeletingSeries}
          pendingLabel="Excluindo..."
          onConfirm={() => {
            void (async () => {
              try {
                await onDeleteSeries(event)
                setDeleteSeriesOpen(false)
              } catch {
                // Keep the dialog open so the user can retry.
              }
            })()
          }}
        />
      ) : null}
      {canUpdate && hasInstallments && !isSession ? (
        <CustomAlertDialog
          open={removeInstallmentsOpen}
          onOpenChange={setRemoveInstallmentsOpen}
          title="Remover parcelamento?"
          description={
            <>
              Essa ação remove as {installments.total} parcelas de{" "}
              <span className="font-medium text-foreground">{event.title}</span>
              .
            </>
          }
          confirmLabel="Remover parcelamento"
          cancelLabel="Voltar"
          isPending={isRemovingInstallments}
          pendingLabel="Removendo..."
          onConfirm={() => {
            void (async () => {
              try {
                await onRemoveInstallments(event)
                setRemoveInstallmentsOpen(false)
              } catch {
                // Keep the dialog open so the user can retry.
              }
            })()
          }}
        />
      ) : null}
      {canUpdate && isPaid && !hasInstallments ? (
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
