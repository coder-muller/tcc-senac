"use client"

import * as React from "react"
import type { RowSelectionState } from "@tanstack/react-table"

import { PAYMENT_METHOD_LABEL } from "@/lib/finances/payment-method"
import { formatBRL } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import { RowCollapse } from "@/components/protected/list/row-collapse"
import { SkeletonRowMenu } from "@/components/protected/list/row-menu"
import type { RowMotion } from "@/components/protected/list/use-row-motion"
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

const LIST_SKELETON_WIDTHS = [
  { title: "w-40", detail: "w-16", amount: "w-20" },
  { title: "w-32", detail: "w-24", amount: "w-16" },
  { title: "w-48", detail: "w-16", amount: "w-20" },
  { title: "w-36", detail: "w-20", amount: "w-24" },
  { title: "w-44", detail: "w-16", amount: "w-16" },
  { title: "w-28", detail: "w-24", amount: "w-20" },
]

// Mirrors the phone rows below: a date heading, then icon, two lines and the
// amount with the row menu.
function FinancesListSkeleton({ showActions }: { showActions: boolean }) {
  return (
    <div className="flex flex-col">
      <div className="border-b bg-muted/40 px-4 py-2">
        <div className="flex h-4 items-center">
          <Skeleton className="h-3 w-12" />
        </div>
      </div>
      {LIST_SKELETON_WIDTHS.map((widths, index) => (
        <div
          key={index}
          className="flex items-center gap-3 border-b px-4 py-3 last:border-b-0"
        >
          <Skeleton className="size-8 shrink-0 rounded-md" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className={cn("h-3.5", widths.title)} />
            <Skeleton className={cn("h-3", widths.detail)} />
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Skeleton className={cn("h-3.5", widths.amount)} />
            {showActions ? <SkeletonRowMenu /> : null}
          </div>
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
  /** Row motion shared by the table and the phone list. */
  motion: { motionOf: (id: string) => RowMotion | undefined }
  rowClassName?: (transaction: TransactionListItem) => string | undefined
  /** Rendered under whichever list is on screen, e.g. `<ListLoadMore />`. */
  footer?: React.ReactNode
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
  motion,
  rowClassName,
  footer,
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
            cn(
              canUpdate && !canOpen(transaction) && "cursor-default",
              rowClassName?.(transaction)
            ) || undefined
          }
          rowMotion={motion}
          footer={footer}
        />
      </div>

      <div
        className={cn(
          "transition-opacity duration-150 md:hidden",
          isFetching && !isLoading && "opacity-60"
        )}
      >
        {isLoading ? (
          <FinancesListSkeleton showActions={showActions} />
        ) : groups.length === 0 ? (
          emptyState
        ) : (
          <>
            {groups.map((group, groupIndex) => {
              const groupKey = group.date ?? "all"
              // The heading leaves with its last row, so the screen does not
              // jump when the refetch drops the group.
              const isGroupLeaving = group.items.every(
                (transaction) => motion.motionOf(transaction.id) === "exit"
              )

              return (
                <RowCollapse
                  key={groupKey}
                  rowId={`group:${groupKey}`}
                  motion={isGroupLeaving ? "exit" : undefined}
                >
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
                        <RowCollapse
                          key={transaction.id}
                          as="li"
                          rowId={transaction.id}
                          motion={motion.motionOf(transaction.id)}
                          className={cn(
                            "group/row",
                            !isLastItem && "border-b",
                            rowClassName?.(transaction)
                          )}
                        >
                          <div
                            className={cn(
                              "flex items-center gap-3 px-4 py-3",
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
                                  {formatTransactionDate(
                                    transaction.occurredOn
                                  )}
                                </p>
                              )}
                              {transaction.categoryName ? (
                                <p className="text-xs text-muted-foreground">
                                  {transaction.categoryName}
                                </p>
                              ) : null}
                              {transaction.paymentMethod ? (
                                <p className="text-xs text-muted-foreground">
                                  {
                                    PAYMENT_METHOD_LABEL[
                                      transaction.paymentMethod
                                    ]
                                  }
                                </p>
                              ) : null}
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <span
                                className={cn(
                                  "text-sm font-medium tabular-nums",
                                  transaction.type === "EXPENSE" &&
                                    "text-destructive"
                                )}
                              >
                                {formatBRL(transaction.amount)}
                              </span>
                              {showActions ? (
                                <TransactionRowActions
                                  transaction={transaction}
                                  canUpdate={canUpdate}
                                  canDelete={canDelete}
                                  isBusy={busyTransactionIds.has(
                                    transaction.id
                                  )}
                                  onEdit={() => onEdit(transaction)}
                                  onDelete={() => onDelete([transaction])}
                                />
                              ) : null}
                            </div>
                          </div>
                        </RowCollapse>
                      )
                    })}
                  </ul>
                </RowCollapse>
              )
            })}
            {footer}
          </>
        )}
      </div>
    </>
  )
}
