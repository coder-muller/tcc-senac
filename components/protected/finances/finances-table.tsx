"use client"

import type { TransactionListItem } from "@/server/transactions/transaction-schema"
import { PAYMENT_METHOD_LABEL } from "@/lib/finances/payment-method"
import { formatBRL } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { formatTransactionDate } from "./transaction-format"
import { TransactionRowActions } from "./transaction-row-actions"
import { TransactionTypeIcon } from "./transaction-type-icon"

function isRowInteractive(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(target.closest("a, button, [role='menuitem']"))
  )
}

type TransactionGroup = {
  date: string
  items: TransactionListItem[]
}

function groupTransactionsByDate(
  transactions: TransactionListItem[]
): TransactionGroup[] {
  const groups: TransactionGroup[] = []

  for (const transaction of transactions) {
    const current = groups[groups.length - 1]
    if (current && current.date === transaction.occurredOn) {
      current.items.push(transaction)
      continue
    }

    groups.push({ date: transaction.occurredOn, items: [transaction] })
  }

  return groups
}

type FinancesTableProps = {
  transactions: TransactionListItem[]
  canUpdate: boolean
  canDelete: boolean
  onEdit: (transaction: TransactionListItem) => void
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
  const groups = groupTransactionsByDate(transactions)

  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="px-4 text-muted-foreground">
                Transação
              </TableHead>
              <TableHead className="px-4 text-muted-foreground">
                Método
              </TableHead>
              <TableHead className="px-4 text-muted-foreground">Data</TableHead>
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
            {transactions.map((transaction) => {
              const isLocked = Boolean(
                transaction.eventId || transaction.installmentId
              )

              return (
                <TableRow
                  key={transaction.id}
                  className={cn(
                    showActions && "group/row",
                    canUpdate && !isLocked && "cursor-pointer"
                  )}
                  onClick={(event) => {
                    if (
                      !canUpdate ||
                      isLocked ||
                      isRowInteractive(event.target)
                    ) {
                      return
                    }
                    onEdit(transaction)
                  }}
                >
                  <TableCell className="px-4 py-3">
                    <div className="flex max-w-md min-w-0 items-center gap-3">
                      <TransactionTypeIcon type={transaction.type} />
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <p className="truncate text-sm font-medium">
                          {transaction.description}
                        </p>
                        {transaction.categoryName ? (
                          <p className="truncate text-xs text-muted-foreground">
                            {transaction.categoryName}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    {transaction.paymentMethod ? (
                      <span className="text-muted-foreground">
                        {PAYMENT_METHOD_LABEL[transaction.paymentMethod]}
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <span className="text-muted-foreground tabular-nums">
                      {formatTransactionDate(transaction.occurredOn)}
                    </span>
                  </TableCell>
                  <TableCell className="px-4 py-3 text-right">
                    <span
                      className={cn(
                        "font-medium tabular-nums",
                        transaction.type === "EXPENSE" && "text-destructive"
                      )}
                    >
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
              )
            })}
          </TableBody>
        </Table>
      </div>

      <div className="md:hidden">
        {groups.map((group, groupIndex) => (
          <section key={group.date}>
            <h2 className="border-b bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground tabular-nums">
              {formatTransactionDate(group.date)}
            </h2>
            <ul>
              {group.items.map((transaction, itemIndex) => {
                const isLastItem =
                  groupIndex === groups.length - 1 &&
                  itemIndex === group.items.length - 1
                const isLocked = Boolean(
                  transaction.eventId || transaction.installmentId
                )

                return (
                  <li
                    key={transaction.id}
                    className={cn(
                      "group/row flex min-h-11 items-center gap-3 px-4 py-3",
                      !isLastItem && "border-b",
                      canUpdate && !isLocked && "cursor-pointer"
                    )}
                    onClick={(event) => {
                      if (
                        !canUpdate ||
                        isLocked ||
                        isRowInteractive(event.target)
                      ) {
                        return
                      }
                      onEdit(transaction)
                    }}
                  >
                    <TransactionTypeIcon type={transaction.type} />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <p className="truncate text-sm font-medium">
                        {transaction.description}
                      </p>
                      {transaction.categoryName ? (
                        <p className="text-xs text-muted-foreground">
                          {transaction.categoryName}
                        </p>
                      ) : null}
                      {transaction.paymentMethod ? (
                        <p className="text-xs text-muted-foreground">
                          {PAYMENT_METHOD_LABEL[transaction.paymentMethod]}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <span
                        className={cn(
                          "text-sm font-medium tabular-nums",
                          transaction.type === "EXPENSE" && "text-destructive"
                        )}
                      >
                        {formatBRL(transaction.amount)}
                      </span>
                      {showActions ? (
                        <TransactionRowActions
                          transaction={transaction}
                          canUpdate={canUpdate}
                          canDelete={canDelete}
                          onEdit={onEdit}
                          onDelete={onDelete}
                          isDeleting={deletingTransactionId === transaction.id}
                        />
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}
