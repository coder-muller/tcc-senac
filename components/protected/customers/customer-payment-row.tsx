"use client"

import { useState } from "react"
import Link from "next/link"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import {
  ArrowUpRightIcon,
  BadgeCheckIcon,
  BanknoteIcon,
  MoreHorizontalIcon,
  PencilIcon,
  RotateCcwIcon,
  TrashIcon,
} from "lucide-react"

import { toISODate } from "@/lib/calendar"
import { PAYMENT_METHOD_LABEL } from "@/lib/finances/payment-method"
import { formatBRL, parseDateValue } from "@/lib/formatters"
import type { CustomerPayment } from "@/lib/payments"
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

/**
 * A payment behind an event is governed by the event permission; one booked on
 * the customer alone is a plain receivable, governed by the transaction
 * permission its server action asks for.
 */
export type PaymentPermissions = {
  event: { canUpdate: boolean; canDelete: boolean }
  unlinked: { canUpdate: boolean; canDelete: boolean }
}

type CustomerPaymentRowProps = {
  payment: CustomerPayment
  /** Hidden when the row already sits inside its own event card. */
  showEvent?: boolean
  permissions: PaymentPermissions
  isPending: boolean
  onPay: (payment: CustomerPayment) => void
  onEdit: (payment: CustomerPayment) => void
  onUnpay: (payment: CustomerPayment) => Promise<void>
  onDelete: (payment: CustomerPayment) => Promise<void>
}

/**
 * A plan of one is either a payment left open on purpose or what is left of a
 * plan after deletions, so the label follows the state instead of the origin.
 */
export function paymentKindLabel(payment: CustomerPayment) {
  if (payment.source === "direct") return "À vista"
  if (payment.totalCount > 1) return `${payment.number}/${payment.totalCount}`

  return payment.transactionId ? "Única" : "Em aberto"
}

/** Sentence-case description used in dialog copy, e.g. "Parcela 2/3 de R$ 90,00". */
export function describePayment(payment: CustomerPayment) {
  const amount = formatBRL(payment.paidAmount ?? payment.amount)

  if (payment.source === "direct") return `Pagamento à vista de ${amount}`

  if (payment.totalCount > 1) {
    return `Parcela ${payment.number}/${payment.totalCount} de ${amount}`
  }

  return payment.transactionId
    ? `Pagamento de ${amount}`
    : `Pagamento em aberto de ${amount}`
}

/**
 * Paid rows only differed by font weight, and the method label was hidden below
 * `sm`, so the mark carries the state at every width and the detail moves into
 * its tooltip. Deliberately uncolored: red is reserved for what is overdue.
 */
function PaidMark({ payment }: { payment: CustomerPayment }) {
  const paidOn = parseDateValue(payment.paidOn)
  const methodLabel = payment.paymentMethod
    ? PAYMENT_METHOD_LABEL[payment.paymentMethod]
    : null

  const label = [
    paidOn
      ? `Pago em ${format(paidOn, "d 'de' MMMM 'de' yyyy", { locale: ptBR })}`
      : "Pago",
    methodLabel,
  ]
    .filter(Boolean)
    .join(" · ")

  return (
    <Tooltip>
      <TooltipTrigger render={<span className="flex shrink-0" />}>
        <BadgeCheckIcon aria-hidden className="size-4 text-muted-foreground" />
        <span className="sr-only">{label}</span>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

function DateBlock({ value }: { value: string }) {
  const date = parseDateValue(value)

  if (!date) {
    return <span className="w-9 shrink-0" aria-hidden />
  }

  return (
    <time
      dateTime={value}
      className="flex w-9 shrink-0 flex-col items-center leading-none select-none"
    >
      <span className="text-sm font-semibold tabular-nums">
        {format(date, "d")}
      </span>
      <span className="mt-0.5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
        {format(date, "MMM", { locale: ptBR }).replace(".", "")}
      </span>
    </time>
  )
}

export function CustomerPaymentRow({
  payment,
  showEvent = true,
  permissions,
  isPending,
  onPay,
  onEdit,
  onUnpay,
  onDelete,
}: CustomerPaymentRowProps) {
  const { canUpdate, canDelete } = payment.eventId
    ? permissions.event
    : permissions.unlinked
  const [menuOpen, setMenuOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const isPaid = payment.status === "paid"
  const isOverdue = payment.status === "overdue"
  const isDirect = payment.source === "direct"
  const isEventCanceled = payment.eventCanceledAt !== null
  const isLocked = isPaid || isEventCanceled

  const kindLabel = paymentKindLabel(payment)

  const eventHref = payment.eventStart
    ? `/calendar?date=${toISODate(payment.eventStart)}`
    : null
  const canRemove = canDelete && (isDirect || !isLocked)
  const showMenu = canUpdate || canDelete

  return (
    <>
      <div className="group/row -mx-2 flex min-h-11 items-center gap-3 rounded-md px-2 py-1.5 transition-colors duration-150 ease-out-strong hover:bg-muted/60">
        <DateBlock value={payment.sortDate} />

        <span className="w-16 shrink-0 truncate text-xs text-muted-foreground tabular-nums">
          {kindLabel}
        </span>

        {showEvent ? (
          <span
            className={cn(
              "min-w-0 flex-1 truncate text-sm",
              isLocked && "text-muted-foreground"
            )}
            title={payment.title}
          >
            {payment.title}
          </span>
        ) : (
          <span className="min-w-0 flex-1" aria-hidden />
        )}

        {isEventCanceled ? (
          <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            Evento cancelado
          </span>
        ) : isOverdue ? (
          <span className="shrink-0 rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-destructive">
            Vencida
          </span>
        ) : null}

        {isPaid ? <PaidMark payment={payment} /> : null}

        <span
          className={cn(
            "shrink-0 text-sm tabular-nums",
            isPaid ? "text-muted-foreground" : "font-medium"
          )}
        >
          {formatBRL(payment.paidAmount ?? payment.amount)}
        </span>

        {showMenu ? (
          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Ações para o pagamento de ${formatBRL(payment.paidAmount ?? payment.amount)} em ${payment.title}`}
                  className={cn(
                    "shrink-0 text-muted-foreground transition-opacity duration-150",
                    menuOpen
                      ? "opacity-100"
                      : "md:pointer-events-none md:opacity-0 md:group-hover/row:pointer-events-auto md:group-hover/row:opacity-100 md:focus-visible:pointer-events-auto md:focus-visible:opacity-100"
                  )}
                >
                  {isPending ? <Spinner /> : <MoreHorizontalIcon />}
                </Button>
              }
            />
            <DropdownMenuContent align="end">
              <DropdownMenuGroup>
                {canUpdate && !isDirect ? (
                  <>
                    {isPaid ? (
                      <DropdownMenuItem
                        disabled={isPending}
                        onClick={() => {
                          void onUnpay(payment)
                        }}
                      >
                        <RotateCcwIcon />
                        Desfazer pagamento
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem
                        disabled={isPending || isEventCanceled}
                        onClick={() => onPay(payment)}
                      >
                        <BanknoteIcon />
                        Registrar pagamento
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      disabled={isPending || isLocked}
                      onClick={() => onEdit(payment)}
                    >
                      <PencilIcon />
                      Editar
                    </DropdownMenuItem>
                  </>
                ) : null}
                {eventHref ? (
                  <DropdownMenuItem render={<Link href={eventHref} />}>
                    <ArrowUpRightIcon />
                    Ir para o evento
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuGroup>
              {canRemove ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={isPending}
                    onClick={() => setDeleteOpen(true)}
                  >
                    <TrashIcon />
                    Excluir
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      {canRemove ? (
        <CustomAlertDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title={isDirect ? "Excluir pagamento?" : "Excluir parcela?"}
          description={
            isDirect ? (
              <>
                O pagamento à vista de{" "}
                <span className="font-medium text-foreground">
                  {formatBRL(payment.paidAmount ?? payment.amount)}
                </span>{" "}
                {payment.eventId ? ` em ${payment.title}` : ""} será removido do
                financeiro.
              </>
            ) : (
              <>
                A parcela{" "}
                <span className="font-medium text-foreground">
                  {payment.number}/{payment.totalCount}
                </span>{" "}
                de {formatBRL(payment.amount)} será removida e as demais serão
                renumeradas.
              </>
            )
          }
          confirmLabel={isDirect ? "Excluir pagamento" : "Excluir parcela"}
          isPending={isPending}
          pendingLabel="Excluindo..."
          onConfirm={() => {
            void (async () => {
              try {
                await onDelete(payment)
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
