"use client"

import Link from "next/link"

import { toISODate } from "@/lib/calendar"
import { formatBRL } from "@/lib/formatters"
import type { CustomerPayment } from "@/lib/payments"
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
  EditIcon,
  DeleteIcon,
  Cash01Icon,
  RotateLeft01Icon,
} from "@hugeicons/core-free-icons"

/**
 * A payment behind an event is governed by the event permission; one booked on
 * the customer alone is a plain receivable, governed by the transaction
 * permission its server action asks for.
 */
export type PaymentPermissions = {
  event: { canUpdate: boolean; canDelete: boolean }
  unlinked: { canUpdate: boolean; canDelete: boolean }
}

export function resolvePaymentPermissions(
  payment: CustomerPayment,
  permissions: PaymentPermissions
) {
  return payment.eventId ? permissions.event : permissions.unlinked
}

/**
 * A paid row or one behind a canceled event is settled; nothing moves it. A
 * canceled session of a package is the exception: the package was sold whole,
 * so the session stays owed until paid or forgiven.
 */
export function isPaymentLocked(payment: CustomerPayment) {
  return (
    payment.status === "paid" ||
    (payment.eventCanceledAt !== null && payment.seriesId === null)
  )
}

/** An open installment the viewer may book as paid. */
export function canPayPayment(
  payment: CustomerPayment,
  permissions: PaymentPermissions
) {
  const { canUpdate } = resolvePaymentPermissions(payment, permissions)

  return (
    canUpdate &&
    payment.source === "installment" &&
    payment.status !== "paid" &&
    !isPaymentLocked(payment)
  )
}

export function canRemovePayment(
  payment: CustomerPayment,
  permissions: PaymentPermissions
) {
  const { canDelete } = resolvePaymentPermissions(payment, permissions)

  return canDelete && (payment.source === "direct" || !isPaymentLocked(payment))
}

type CustomerPaymentRowActionsProps = {
  payment: CustomerPayment
  permissions: PaymentPermissions
  isBusy: boolean
  onPay: () => void
  onEdit: () => void
  onUnpay: () => void
  onDelete: () => void
}

export function CustomerPaymentRowActions({
  payment,
  permissions,
  isBusy,
  onPay,
  onEdit,
  onUnpay,
  onDelete,
}: CustomerPaymentRowActionsProps) {
  const { canUpdate } = resolvePaymentPermissions(payment, permissions)
  const isPaid = payment.status === "paid"
  const isDirect = payment.source === "direct"
  const isEventCanceled = payment.eventCanceledAt !== null && !payment.seriesId
  const isLocked = isPaymentLocked(payment)
  const canRemove = canRemovePayment(payment, permissions)
  const eventHref = payment.eventStart
    ? `/calendar?date=${toISODate(payment.eventStart)}`
    : null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Ações para o pagamento de ${formatBRL(payment.paidAmount ?? payment.amount)} em ${payment.title}`}
            disabled={isBusy}
            className="text-muted-foreground hover:text-foreground"
          />
        }
      >
        <HugeiconsIcon icon={MoreHorizontalCircle01Icon} strokeWidth={2} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuGroup>
          {canUpdate && !isDirect ? (
            <>
              {isPaid ? (
                <DropdownMenuItem onClick={onUnpay}>
                  <HugeiconsIcon icon={RotateLeft01Icon} strokeWidth={2} />
                  Desfazer pagamento
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem disabled={isEventCanceled} onClick={onPay}>
                  <HugeiconsIcon icon={Cash01Icon} strokeWidth={2} />
                  Registrar pagamento
                </DropdownMenuItem>
              )}
              <DropdownMenuItem disabled={isLocked} onClick={onEdit}>
                <HugeiconsIcon icon={EditIcon} strokeWidth={2} />
                Editar
              </DropdownMenuItem>
            </>
          ) : null}
          {eventHref ? (
            <DropdownMenuItem render={<Link href={eventHref} />}>
              <HugeiconsIcon icon={ArrowUpRightIcon} strokeWidth={2} />
              Abrir no calendário
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuGroup>
        {canRemove ? (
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
