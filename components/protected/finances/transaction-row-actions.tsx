"use client"

import {
  LockIcon,
  MoreHorizontalIcon,
  PencilIcon,
  TrashIcon,
} from "lucide-react"

import type { TransactionListItem } from "@/server/transactions/transaction-schema"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

// A settled installment carries no event when its plan hangs off the
// customer alone, so the parcel link is what locks it.
export function isTransactionLocked(transaction: TransactionListItem) {
  return transaction.eventId !== null || transaction.installmentId !== null
}

type TransactionRowActionsProps = {
  transaction: TransactionListItem
  canUpdate: boolean
  canDelete: boolean
  isBusy: boolean
  onEdit: () => void
  onDelete: () => void
}

export function TransactionRowActions({
  transaction,
  canUpdate,
  canDelete,
  isBusy,
  onEdit,
  onDelete,
}: TransactionRowActionsProps) {
  const isEventLinked = transaction.eventId !== null
  const isLocked = isTransactionLocked(transaction)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={
              isLocked
                ? `${transaction.description} está vinculada ${isEventLinked ? "a um evento" : "a uma parcela"}`
                : `Ações para ${transaction.description}`
            }
            disabled={isBusy}
            className="text-muted-foreground hover:text-foreground"
          />
        }
      >
        {isLocked ? <LockIcon /> : <MoreHorizontalIcon />}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className={isLocked ? "max-w-64" : "w-40"}
      >
        {isLocked ? (
          <DropdownMenuLabel className="font-normal text-pretty">
            {isEventLinked
              ? "Criada a partir de um evento. Não pode ser editada."
              : "Criada a partir de uma parcela. Não pode ser editada."}
          </DropdownMenuLabel>
        ) : (
          <>
            {canUpdate ? (
              <DropdownMenuItem onClick={onEdit}>
                <PencilIcon />
                Editar
              </DropdownMenuItem>
            ) : null}

            {canUpdate && canDelete ? <DropdownMenuSeparator /> : null}

            {canDelete ? (
              <DropdownMenuItem variant="destructive" onClick={onDelete}>
                <TrashIcon />
                Excluir
              </DropdownMenuItem>
            ) : null}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
