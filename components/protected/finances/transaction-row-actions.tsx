"use client"

import { useState } from "react"
import {
  LockIcon,
  MoreHorizontalIcon,
  PencilIcon,
  TrashIcon,
} from "lucide-react"

import type { TransactionListItem } from "@/server/transactions/transaction-schema"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Spinner } from "@/components/ui/spinner"

import { TRANSACTION_TYPE_LABEL } from "./transaction-labels"

type TransactionRowActionsProps = {
  transaction: TransactionListItem
  canUpdate: boolean
  canDelete: boolean
  onEdit: (transaction: TransactionListItem) => void
  onDelete: (transactionId: string) => Promise<void>
  isDeleting: boolean
}

export function TransactionRowActions({
  transaction,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  isDeleting,
}: TransactionRowActionsProps) {
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const isEventLinked = Boolean(transaction.eventId)
  // A settled installment carries no event when its plan hangs off the
  // customer alone, so the parcel link is what locks it.
  const isLocked = isEventLinked || Boolean(transaction.installmentId)
  const lockedReason = isEventLinked ? "a um evento" : "a uma parcela"

  if (!canUpdate && !canDelete) {
    return null
  }

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={
                isLocked
                  ? `${transaction.description} está vinculada ${lockedReason}`
                  : `Ações para ${transaction.description}`
              }
              className={cn(
                "text-muted-foreground transition-opacity duration-150",
                menuOpen
                  ? "opacity-100"
                  : "md:pointer-events-none md:opacity-0 md:group-hover/row:pointer-events-auto md:group-hover/row:opacity-100 md:focus-visible:pointer-events-auto md:focus-visible:opacity-100"
              )}
            >
              {isLocked ? <LockIcon /> : <MoreHorizontalIcon />}
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="max-w-64">
          {isLocked ? (
            <DropdownMenuGroup>
              <DropdownMenuLabel className="font-normal text-pretty">
                {isEventLinked
                  ? "Criada a partir de um evento. Não pode ser editada."
                  : "Criada a partir de uma parcela. Não pode ser editada."}
              </DropdownMenuLabel>
            </DropdownMenuGroup>
          ) : (
            <>
              <DropdownMenuGroup>
                {canUpdate ? (
                  <DropdownMenuItem onClick={() => onEdit(transaction)}>
                    <PencilIcon />
                    Editar
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuGroup>
              {canDelete ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={isDeleting}
                    onClick={() => setDeleteOpen(true)}
                  >
                    {isDeleting ? <Spinner /> : <TrashIcon />}
                    {isDeleting ? "Excluindo..." : "Excluir"}
                  </DropdownMenuItem>
                </>
              ) : null}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {isLocked ? null : (
        <CustomAlertDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="Excluir transação?"
          description={
            <>
              Essa ação remove{" "}
              <span className="font-medium text-foreground">
                {transaction.description}
              </span>{" "}
              ({TRANSACTION_TYPE_LABEL[transaction.type]}) de forma permanente.
            </>
          }
          confirmLabel="Excluir transação"
          isPending={isDeleting}
          pendingLabel="Excluindo..."
          onConfirm={() => {
            void (async () => {
              try {
                await onDelete(transaction.id)
                setDeleteOpen(false)
              } catch {
                // Keep the dialog open so the user can retry.
              }
            })()
          }}
        />
      )}
    </>
  )
}
