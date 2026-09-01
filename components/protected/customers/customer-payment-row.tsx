"use client"

import { useState } from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import {
  BanknoteIcon,
  MoreHorizontalIcon,
  PencilIcon,
  RotateCcwIcon,
  TrashIcon,
} from "lucide-react"

import { formatBRL, parseDateValue } from "@/lib/formatters"
import { PAYMENT_METHOD_LABEL } from "@/lib/finances/payment-method"
import type { CustomerInstallment, InstallmentStatus } from "@/lib/installments"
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

type CustomerInstallmentRowProps = {
  installment: CustomerInstallment
  status: InstallmentStatus
  canUpdate: boolean
  canDelete: boolean
  isPending: boolean
  onPay: (installment: CustomerInstallment) => void
  onEdit: (installment: CustomerInstallment) => void
  onUnpay: (installment: CustomerInstallment) => Promise<void>
  onDelete: (installment: CustomerInstallment) => Promise<void>
}

function DueDateBlock({ value }: { value: string }) {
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

export function CustomerInstallmentRow({
  installment,
  status,
  canUpdate,
  canDelete,
  isPending,
  onPay,
  onEdit,
  onUnpay,
  onDelete,
}: CustomerInstallmentRowProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const isPaid = status === "paid"
  const isOverdue = status === "overdue"
  const isEventCanceled = installment.eventCanceledAt !== null
  const isLocked = isPaid || isEventCanceled

  const methodLabel = installment.paymentMethod
    ? PAYMENT_METHOD_LABEL[installment.paymentMethod]
    : null

  const showMenu = canUpdate || canDelete

  return (
    <>
      <div className="group/row -mx-2 flex min-h-11 items-center gap-3 rounded-md px-2 py-1.5 transition-colors duration-150 ease-out-strong hover:bg-muted/60">
        <DueDateBlock value={installment.dueDate} />

        <span className="w-9 shrink-0 text-xs text-muted-foreground tabular-nums">
          {installment.number}/{installment.totalCount}
        </span>

        <span
          className={cn(
            "min-w-0 flex-1 truncate text-sm",
            isLocked && "text-muted-foreground"
          )}
          title={installment.eventTitle}
        >
          {installment.eventTitle}
        </span>

        {isEventCanceled ? (
          <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            Evento cancelado
          </span>
        ) : isOverdue ? (
          <span className="shrink-0 rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-destructive">
            Vencida
          </span>
        ) : null}

        {isPaid && methodLabel ? (
          <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">
            {methodLabel}
          </span>
        ) : null}

        <span
          className={cn(
            "shrink-0 text-sm tabular-nums",
            isPaid ? "text-muted-foreground" : "font-medium"
          )}
        >
          {formatBRL(installment.paidAmount ?? installment.amount)}
        </span>

        {showMenu ? (
          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Ações para a parcela ${installment.number} de ${installment.totalCount}`}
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
              {canUpdate ? (
                <DropdownMenuGroup>
                  {isPaid ? (
                    <DropdownMenuItem
                      disabled={isPending}
                      onClick={() => {
                        void onUnpay(installment)
                      }}
                    >
                      <RotateCcwIcon />
                      Desfazer pagamento
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem
                      disabled={isPending || isEventCanceled}
                      onClick={() => onPay(installment)}
                    >
                      <BanknoteIcon />
                      Registrar pagamento
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    disabled={isPending || isLocked}
                    onClick={() => onEdit(installment)}
                  >
                    <PencilIcon />
                    Editar
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              ) : null}
              {canUpdate && canDelete ? <DropdownMenuSeparator /> : null}
              {canDelete ? (
                <DropdownMenuItem
                  variant="destructive"
                  disabled={isPending || isLocked}
                  onClick={() => setDeleteOpen(true)}
                >
                  <TrashIcon />
                  Excluir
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
          title="Excluir parcela?"
          description={
            <>
              A parcela{" "}
              <span className="font-medium text-foreground">
                {installment.number}/{installment.totalCount}
              </span>{" "}
              de {formatBRL(installment.amount)} será removida e as demais serão
              renumeradas.
            </>
          }
          confirmLabel="Excluir parcela"
          isPending={isPending}
          pendingLabel="Excluindo..."
          onConfirm={() => {
            void (async () => {
              try {
                await onDelete(installment)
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
