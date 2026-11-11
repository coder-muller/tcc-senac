"use client"

import React, { useState, type CSSProperties, type ReactNode } from "react"
import Link from "next/link"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import {
  formatSessionPosition,
  formatTimeRange,
  formatWaitingWait,
  getEventPaymentState,
  isEventConfirmed,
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Spinner } from "@/components/ui/spinner"

import {
  EventDetailsClose,
  EventDetailsDescription,
  EventDetailsSurface,
  EventDetailsTitle,
} from "./event-details-surface"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import {
  Tick02Icon,
  EditIcon,
  DeleteIcon,
  Cash01Icon,
  Layers01Icon,
  UnavailableIcon,
  Cancel01Icon,
  ArrowUpRight01Icon,
  Clock01Icon,
  MoreHorizontalIcon,
} from "@hugeicons/core-free-icons"

function capitalizeFirst(value: string) {
  return value.charAt(0).toLocaleUpperCase("pt-BR") + value.slice(1)
}

function DetailRow({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="flex min-h-9 items-center gap-4">
      <dt className="w-24 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="flex min-w-0 flex-1 items-center gap-2">{children}</dd>
    </div>
  )
}

type ActionTileTone = "brand" | "waiting"

/**
 * One quick action as a block: what it is, and where it stands now. A toggle
 * that is on takes its colour - steel for an answer, amber for the wait - so
 * the state reads before the words do.
 */
function ActionTile({
  icon,
  label,
  state,
  active = false,
  tone = "brand",
  pending = false,
  ...props
}: Omit<React.ComponentProps<"button">, "children"> & {
  icon: IconSvgElement
  label: string
  state: string
  active?: boolean
  tone?: ActionTileTone
  pending?: boolean
}) {
  return (
    <button
      type="button"
      disabled={pending}
      className={cn(
        "group/tile flex min-w-0 flex-col items-start gap-3 rounded-xl border bg-card p-3 text-left outline-none",
        "transition-[background-color,border-color,color,scale] duration-150 ease-out",
        "hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/50 enabled:active:scale-[0.96]",
        "disabled:cursor-progress",
        active &&
          tone === "brand" &&
          "border-brand/25 bg-brand-muted text-brand-muted-foreground hover:bg-brand-muted",
        active &&
          tone === "waiting" &&
          "border-calendar-waiting/30 bg-calendar-waiting/10 text-calendar-waiting hover:bg-calendar-waiting/15"
      )}
      {...props}
    >
      <span
        aria-hidden
        className={cn(
          "grid size-7 place-items-center rounded-full bg-muted text-foreground transition-colors duration-150 ease-out",
          active && tone === "brand" && "bg-brand text-brand-foreground",
          active && tone === "waiting" && "bg-calendar-waiting text-background"
        )}
      >
        {pending ? (
          <Spinner className="size-3.5" />
        ) : (
          <HugeiconsIcon icon={icon} strokeWidth={2} className="size-3.5" />
        )}
      </span>
      <span className="flex w-full min-w-0 flex-col gap-0.5">
        <span className="truncate text-sm font-medium">{label}</span>
        <span
          className={cn(
            "truncate text-xs tabular-nums",
            active ? "opacity-80" : "text-muted-foreground"
          )}
        >
          {state}
        </span>
      </span>
    </button>
  )
}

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
  const [detailsOpen, setDetailsOpen] = useState(false)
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

  const canPay = canUpdate && !isPaid && !hasInstallments
  const canRemovePayment = canUpdate && isPaid && !hasInstallments
  const canDropInstallments = canUpdate && hasInstallments && !isSession
  const hasMoreActions =
    canCancel || canDropInstallments || canRemovePayment || canDelete
  const dateLabel = capitalizeFirst(
    format(event.start, "EEEE, d 'de' MMMM", { locale: ptBR })
  )
  const paymentLabel = isSession
    ? null
    : installments
      ? installmentsLabel
      : isPaid
        ? "Pago"
        : event.customerId || canPay
          ? "Em aberto"
          : null

  const showConfirmation =
    confirmationsEnabled && Boolean(event.customerId) && !event.canceledAt
  const canWait = waitingEnabled && canUpdate && !event.canceledAt
  /** Short enough for a tile; the row, when shown instead, adds the date. */
  const confirmationState = confirmed
    ? event.confirmedBy === "organization"
      ? "Por você"
      : "Pelo cliente"
    : "Pendente"
  const waitingState = waiting
    ? event.waitingAt
      ? capitalizeFirst(formatWaitingWait(event.waitingAt, new Date()))
      : "Agora"
    : "Não"

  /** The dialog steps aside before another one takes the stage. */
  function handOff(action: () => void) {
    setDetailsOpen(false)
    action()
  }

  const trigger = (
    <button
      type="button"
      data-event-tone={event.tone}
      aria-label={ariaLabel}
      aria-haspopup="dialog"
      className={triggerClassName}
      style={triggerStyle}
      onClick={() => setDetailsOpen(true)}
    />
  )

  const surface = showMenu ? (
    <ContextMenuTrigger render={trigger}>{children}</ContextMenuTrigger>
  ) : (
    <button
      type="button"
      data-event-tone={event.tone}
      aria-label={ariaLabel}
      aria-haspopup="dialog"
      className={triggerClassName}
      style={triggerStyle}
      onClick={() => setDetailsOpen(true)}
    >
      {children}
    </button>
  )

  const showFooter = canUpdate || hasMoreActions

  const footer = showFooter ? (
    <div className="flex items-center gap-2 border-t px-6 py-4">
      {hasMoreActions ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Mais ações"
                className="max-md:size-11"
              />
            }
          >
            <HugeiconsIcon icon={MoreHorizontalIcon} strokeWidth={2} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-52">
            {canCancel ? (
              <DropdownMenuGroup>
                <DropdownMenuItem
                  variant="destructive"
                  disabled={isCanceling}
                  onClick={() => handOff(() => setCancelOpen(true))}
                >
                  <HugeiconsIcon icon={UnavailableIcon} strokeWidth={2} />
                  Cancelar evento
                </DropdownMenuItem>
              </DropdownMenuGroup>
            ) : null}
            {canDropInstallments || canRemovePayment ? (
              <DropdownMenuGroup>
                {canDropInstallments ? (
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={isRemovingInstallments || !canRemoveInstallments}
                    onClick={() =>
                      handOff(() => setRemoveInstallmentsOpen(true))
                    }
                  >
                    <HugeiconsIcon icon={Cash01Icon} strokeWidth={2} />
                    Remover parcelamento
                  </DropdownMenuItem>
                ) : null}
                {canRemovePayment ? (
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={isRemovingPayment}
                    onClick={() => handOff(() => setRemovePaymentOpen(true))}
                  >
                    <HugeiconsIcon icon={Cash01Icon} strokeWidth={2} />
                    Remover pagamento
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuGroup>
            ) : null}
            {canDelete ? (
              <>
                {canCancel || canDropInstallments || canRemovePayment ? (
                  <DropdownMenuSeparator />
                ) : null}
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={isDeleting}
                    onClick={() => handOff(() => setDeleteOpen(true))}
                  >
                    <HugeiconsIcon icon={DeleteIcon} strokeWidth={2} />
                    {isSession ? "Excluir sessão" : "Excluir evento"}
                  </DropdownMenuItem>
                  {series ? (
                    <DropdownMenuItem
                      variant="destructive"
                      disabled={isDeletingSeries}
                      onClick={() => handOff(() => setDeleteSeriesOpen(true))}
                    >
                      <HugeiconsIcon icon={Layers01Icon} strokeWidth={2} />
                      Excluir pacote ({series.total})
                    </DropdownMenuItem>
                  ) : null}
                </DropdownMenuGroup>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      {canUpdate ? (
        <Button
          type="button"
          className="ml-auto max-md:h-11 max-md:flex-1"
          onClick={() => handOff(() => onEdit(event))}
        >
          <HugeiconsIcon
            icon={EditIcon}
            strokeWidth={2}
            data-icon="inline-start"
          />
          Editar
        </Button>
      ) : null}
    </div>
  ) : null

  const details = (
    <EventDetailsSurface
      open={detailsOpen}
      onOpenChange={setDetailsOpen}
      tone={event.tone}
      footer={footer}
    >
      <div className="flex items-start gap-4 px-6 pt-6 pb-4">
        <span
          aria-hidden
          className={cn(
            "mt-1 w-1 self-stretch rounded-full",
            waiting ? "bg-calendar-waiting" : "bg-(--event-accent)"
          )}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <EventDetailsTitle className="text-xl leading-tight font-semibold tracking-tight text-balance">
            {event.title}
          </EventDetailsTitle>
          <EventDetailsDescription className="tabular-nums">
            {event.allDay
              ? `${dateLabel}, o dia todo`
              : `${dateLabel}, ${timeLabel}`}
          </EventDetailsDescription>
        </div>
        <EventDetailsClose
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              className="-mt-1 -mr-2 shrink-0 text-muted-foreground"
            />
          }
        >
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
          <span className="sr-only">Fechar</span>
        </EventDetailsClose>
      </div>

      <dl className="flex flex-col px-6 pb-4 text-sm empty:hidden">
        {event.customer ? (
          <DetailRow label="Cliente">
            {event.customerId ? (
              <Link
                href={`/customers/${event.customerId}/agenda`}
                className="group/customer inline-flex min-w-0 items-center gap-1 font-medium outline-none hover:underline hover:underline-offset-4 focus-visible:underline"
              >
                <span className="truncate">{event.customer}</span>
                <HugeiconsIcon
                  icon={ArrowUpRight01Icon}
                  strokeWidth={2}
                  aria-hidden
                  className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 ease-out group-hover/customer:translate-x-px group-hover/customer:-translate-y-px motion-reduce:transition-none"
                />
              </Link>
            ) : (
              <span className="truncate font-medium">{event.customer}</span>
            )}
          </DetailRow>
        ) : null}
        {series ? (
          <DetailRow label="Pacote">
            <span className="tabular-nums">
              {formatSessionPosition(series.number, series.total)},{" "}
              {isPaid ? "paga" : "em aberto"}
            </span>
          </DetailRow>
        ) : null}
        {paymentLabel && !canPay ? (
          <DetailRow label="Pagamento">
            <span className="tabular-nums">{paymentLabel}</span>
          </DetailRow>
        ) : null}
        {showConfirmation && !canConfirm ? (
          <DetailRow label="Confirmação">
            <span>
              {confirmationState}
              {confirmed && event.confirmedAt
                ? `, ${format(event.confirmedAt, "dd/MM 'às' HH:mm")}`
                : ""}
            </span>
          </DetailRow>
        ) : null}
        {waiting && !canWait ? (
          <DetailRow label="Aguardando">
            <span className="font-medium text-calendar-waiting">
              {waitingState}
            </span>
          </DetailRow>
        ) : null}
        {event.canceledAt ? (
          <DetailRow label="Status">
            <span>Cancelado</span>
          </DetailRow>
        ) : null}
      </dl>

      {canConfirm || canWait || canPay ? (
        <div className="grid auto-cols-fr grid-flow-col gap-2 px-6 pb-5">
          {canConfirm ? (
            <ActionTile
              icon={Tick02Icon}
              label="Confirmação"
              state={confirmationState}
              active={confirmed}
              pending={isTogglingConfirmed}
              aria-pressed={confirmed}
              aria-label={
                confirmed ? "Desfazer confirmação" : "Marcar como confirmado"
              }
              onClick={() => {
                void onToggleConfirmed(event, !confirmed).catch(() => {})
              }}
            />
          ) : null}
          {canWait ? (
            <ActionTile
              icon={Clock01Icon}
              label="Aguardando"
              state={waitingState}
              tone="waiting"
              active={waiting}
              pending={isTogglingWaiting}
              aria-pressed={waiting}
              aria-label={
                waiting ? "Marcar como atendido" : "Marcar como aguardando"
              }
              onClick={() => {
                void onToggleWaiting(event, !waiting).catch(() => {})
              }}
            />
          ) : null}
          {canPay ? (
            <ActionTile
              icon={Cash01Icon}
              label="Pagamento"
              state="Em aberto"
              aria-label="Adicionar pagamento"
              onClick={() => handOff(() => onAddPayment(event))}
            />
          ) : null}
        </div>
      ) : null}

      {event.description ? (
        <p className="mx-6 mb-6 rounded-xl bg-muted/50 px-4 py-3 text-sm text-pretty whitespace-pre-line">
          {event.description}
        </p>
      ) : null}
    </EventDetailsSurface>
  )

  return (
    <>
      {details}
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
