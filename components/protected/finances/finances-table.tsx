"use client"

import type { Transaction } from "@/lib/db/schema"
import { formatBRL, parseDateValue } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { TRANSACTION_TYPE_LABEL } from "./transaction-labels"
import { TransactionRowActions } from "./transaction-row-actions"

const dateFormatter = new Intl.DateTimeFormat("pt-BR")

function formatOccurredOn(value: string) {
  const parsed = parseDateValue(value)
  if (!parsed) return value
  return dateFormatter.format(parsed)
}

function isRowInteractive(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(target.closest("a, button, [role='menuitem']"))
  )
}

type FinancesTableProps = {
  transactions: Transaction[]
  canUpdate: boolean
  canDelete: boolean
  onEdit: (transaction: Transaction) => void
  onDelete: (transactionId: string) => Promise<void>
  deletingTransactionId: string | null
}

export function FinancesTable({
  transactions,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  deletingTransactionId,
}: FinancesTableProps) {
  const showActions = canUpdate || canDelete

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="px-4 text-muted-foreground">Data</TableHead>
          <TableHead className="px-4 text-muted-foreground">
            Descrição
          </TableHead>
          <TableHead className="px-4 text-muted-foreground">Tipo</TableHead>
          <TableHead className="px-4 text-right text-muted-foreground">
            Valor
          </TableHead>
          {showActions ? (
            <TableHead className="w-12 px-4">
              <span className="sr-only">Ações</span>
            </TableHead>
          ) : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {transactions.map((transaction) => (
          <TableRow
            key={transaction.id}
            className={cn(canUpdate && "group/row cursor-pointer")}
            onClick={(event) => {
              if (!canUpdate || isRowInteractive(event.target)) return
              onEdit(transaction)
            }}
          >
            <TableCell className="px-4 py-3">
              <span className="text-muted-foreground tabular-nums">
                {formatOccurredOn(transaction.occurredOn)}
              </span>
            </TableCell>
            <TableCell className="px-4 py-3">
              <p className="max-w-xs truncate text-sm font-medium md:max-w-md">
                {transaction.description}
              </p>
            </TableCell>
            <TableCell className="px-4 py-3">
              <Badge variant="secondary">
                {TRANSACTION_TYPE_LABEL[transaction.type]}
              </Badge>
            </TableCell>
            <TableCell className="px-4 py-3 text-right">
              <span className="font-medium tabular-nums">
                {formatBRL(transaction.amount)}
              </span>
            </TableCell>
            {showActions ? (
              <TableCell className="w-12 px-4 py-3 text-right">
                <TransactionRowActions
                  transaction={transaction}
                  canUpdate={canUpdate}
                  canDelete={canDelete}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  isDeleting={deletingTransactionId === transaction.id}
                />
              </TableCell>
            ) : null}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
