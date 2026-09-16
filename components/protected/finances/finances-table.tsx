"use client"

import * as React from "react"
import type { RowSelectionState } from "@tanstack/react-table"

import { PAYMENT_METHOD_LABEL } from "@/lib/finances/payment-method"
import { formatBRL } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import {
  ListTable,
  isRowInteractive,
} from "@/components/protected/list/list-table"
import { Skeleton } from "@/components/ui/skeleton"
import type {
  TransactionListItem,
  TransactionSort,
} from "@/server/transactions/transaction-schema"

import {
  FinancesSkeletonRows,
  buildFinancesColumns,
  financesColumnClassName,
} from "./finances-columns"
import { formatTransactionDate } from "./transaction-format"
import {
  TransactionRowActions,
  isTransactionLocked,
} from "./transaction-row-actions"
import { TransactionTypeIcon } from "./transaction-type-icon"

type TransactionGroup = {
  /** Absent when the list is not in date order, so no heading makes sense. */
  date: string | null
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

function FinancesListSkeleton() {
  return (
    <div className="flex flex-col">
      <div className="border-b px-4 py-2">
        <Skeleton className="h-3 w-12" />
      </div>
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="flex items-center gap-3 border-b px-4 py-3 last:border-b-0"
        >
          <Skeleton className="size-8 rounded-md" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </div>
  )
}

export type FinancesTableProps = {
  transactions: TransactionListItem[] | undefined
  isLoading: boolean
  isFetching: boolean
  sort: TransactionSort
  canUpdate: boolean
  canDelete: boolean
  busyTransactionIds: ReadonlySet<string>
  rowSelection: RowSelectionState
  onRowSelectionChange: React.Dispatch<React.SetStateAction<RowSelectionState>>
  onEdit: (transaction: TransactionListItem) => void
  onDelete: (transactions: TransactionListItem[]) => void
  emptyState: React.ReactNode
}

/**
 * Desktop gets the selectable table; phones keep the list grouped by day,
 * where a checkbox would crowd the row and there is no room for bulk actions.
 */
export function FinancesTable({
  transactions,
  isLoading,
  isFetching,
  sort,
  canUpdate,
  canDelete,
  busyTransactionIds,
  rowSelection,
  onRowSelectionChange,
  onEdit,
  onDelete,
  emptyState,
}: FinancesTableProps) {
  const columns = React.useMemo(
    () =>
      buildFinancesColumns({
        canUpdate,
        canDelete,
        busyTransactionIds,
        onEdit,
        onDelete,
      }),
    [busyTransactionIds, canDelete, canUpdate, onDelete, onEdit]
  )

  // The select column stays put for everyone, disabled where selecting is
  // off limits; only the actions column leaves when nobody can act on it.
  const showActions = canUpdate || canDelete

  const canOpen = (transaction: TransactionListItem) =>
    canUpdate && !isTransactionLocked(transaction)

  // Sorted by amount, the same day would surface again and again down the
  // page; one flat group with the date on each row reads better.
  const groups: TransactionGroup[] =
    sort === "DATE"
      ? groupTransactionsByDate(transactions ?? [])
      : transactions && transactions.length > 0
        ? [{ date: null, items: transactions }]
        : []

  return (
    <>
      <div className="hidden md:block">
        <ListTable
          columns={columns}
          data={transactions}
          getRowId={(transaction) => transaction.id}
          isLoading={isLoading}
          isFetching={isFetching}
          rowSelection={rowSelection}
          onRowSelectionChange={onRowSelectionChange}
          enableRowSelection={(row) =>
            canDelete && !isTransactionLocked(row.original)
          }
          columnClassName={financesColumnClassName}
          hiddenColumnIds={showActions ? [] : ["actions"]}
          skeletonRows={<FinancesSkeletonRows showActions={showActions} />}
          emptyState={emptyState}
          onRowClick={
            canUpdate
              ? (transaction) => {
                  if (canOpen(transaction)) onEdit(transaction)
                }
              : undefined
          }
          rowClassName={(transaction) =>
            canUpdate && !canOpen(transaction) ? "cursor-default" : undefined
          }
        />
      </div>

      <div
        className={cn(
          "transition-opacity duration-150 md:hidden",
          isFetching && !isLoading && "opacity-60 motion-safe:animate-pulse"
        )}
      >
        {isLoading ? (
          <FinancesListSkeleton />
        ) : groups.length === 0 ? (
          emptyState
        ) : (
          groups.map((group, groupIndex) => (
            <section key={group.items[0].id}>
              {group.date ? (
                <h2 className="border-b bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground tabular-nums">
                  {formatTransactionDate(group.date)}
                </h2>
              ) : null}
              <ul>
                {group.items.map((transaction, itemIndex) => {
                  const isLastItem =
                    groupIndex === groups.length - 1 &&
                    itemIndex === group.items.length - 1

                  return (
                    <li
                      key={transaction.id}
                      className={cn(
                        "group/row flex min-h-11 items-center gap-3 px-4 py-3",
                        !isLastItem && "border-b",
                        canOpen(transaction) && "cursor-pointer"
                      )}
                      onClick={(event) => {
                        if (
                          !canOpen(transaction) ||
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
                        {group.date ? null : (
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {formatTransactionDate(transaction.occurredOn)}
                          </p>
                        )}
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
                            isBusy={busyTransactionIds.has(transaction.id)}
                            onEdit={() => onEdit(transaction)}
                            onDelete={() => onDelete([transaction])}
                          />
                        ) : null}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))
        )}
      </div>
    </>
  )
}
