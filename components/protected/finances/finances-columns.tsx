"use client"

import { createColumnHelper } from "@tanstack/react-table"

import { PAYMENT_METHOD_LABEL } from "@/lib/finances/payment-method"
import { formatBRL } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import { SkeletonRowMenu } from "@/components/protected/list/row-menu"
import { selectColumnDef } from "@/components/protected/list/list-select-column"
import { listTableFeatures } from "@/components/protected/list/list-table-features"
import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"
import type { TransactionListItem } from "@/server/transactions/transaction-schema"

import { formatTransactionDate } from "./transaction-format"
import {
  TransactionRowActions,
  isTransactionLocked,
} from "./transaction-row-actions"
import { TransactionTypeIcon } from "./transaction-type-icon"

const columnHelper = createColumnHelper<
  typeof listTableFeatures,
  TransactionListItem
>()

// Shared by the header, the rows and the skeleton rows, so they swap in place
// once data lands.
export const financesColumnClassName: Record<string, string> = {
  select: "w-10 pr-0 pl-4",
  transaction: "min-w-56 md:w-[44%]",
  method: "w-[20%]",
  date: "w-[16%]",
  amount: "w-[20%] text-right",
  actions: "w-14 pr-3 text-right",
}

function EmptyValue() {
  return <span className="text-muted-foreground">—</span>
}

export type FinancesColumnsProps = {
  canUpdate: boolean
  canDelete: boolean
  busyTransactionIds: ReadonlySet<string>
  onEdit: (transaction: TransactionListItem) => void
  onDelete: (transactions: TransactionListItem[]) => void
}

export function buildFinancesColumns({
  canUpdate,
  canDelete,
  busyTransactionIds,
  onEdit,
  onDelete,
}: FinancesColumnsProps) {
  return columnHelper.columns([
    columnHelper.display(
      selectColumnDef<TransactionListItem>({
        canSelect: canDelete,
        allLabel: "Selecionar todas as transações carregadas",
        rowLabel: (transaction) => `Selecionar ${transaction.description}`,
      })
    ),
    columnHelper.accessor("description", {
      id: "transaction",
      header: "Transação",
      cell: ({ row }) => {
        const transaction = row.original

        return (
          <div className="flex min-w-0 items-center gap-3">
            <TransactionTypeIcon type={transaction.type} />
            {/* Fixed to the two-line height so a transaction without a
                category takes the same row as one with it. */}
            <div className="flex h-9 min-w-0 flex-col justify-center">
              <span className="block truncate font-medium">
                {transaction.description}
              </span>
              {transaction.categoryName ? (
                <span className="block truncate text-xs text-muted-foreground">
                  {transaction.categoryName}
                </span>
              ) : null}
            </div>
          </div>
        )
      },
    }),
    columnHelper.accessor("paymentMethod", {
      id: "method",
      header: "Método",
      cell: ({ getValue }) => {
        const method = getValue()

        return method ? (
          <span className="text-muted-foreground">
            {PAYMENT_METHOD_LABEL[method]}
          </span>
        ) : (
          <EmptyValue />
        )
      },
    }),
    columnHelper.accessor("occurredOn", {
      id: "date",
      header: "Data",
      cell: ({ getValue }) => (
        <span className="text-muted-foreground tabular-nums">
          {formatTransactionDate(getValue())}
        </span>
      ),
    }),
    columnHelper.accessor("amount", {
      header: "Valor",
      cell: ({ row }) => (
        <span
          className={cn(
            "font-medium tabular-nums",
            row.original.type === "EXPENSE" && "text-destructive"
          )}
        >
          {formatBRL(row.original.amount)}
        </span>
      ),
    }),
    columnHelper.display({
      id: "actions",
      cell: ({ row }) => {
        const transaction = row.original

        if (!canUpdate && !canDelete) {
          return null
        }

        return (
          // Shown by default; hidden until hover only where hovering
          // exists, so touch keeps it. The lock stays put: it explains why
          // the row does nothing.
          <span
            className={cn(
              "inline-flex opacity-100 transition-opacity duration-150 group-focus-within/row:opacity-100 group-hover/row:opacity-100 has-aria-expanded:opacity-100",
              !isTransactionLocked(transaction) &&
                "[@media(hover:hover)]:opacity-0"
            )}
          >
            <TransactionRowActions
              transaction={transaction}
              canUpdate={canUpdate}
              canDelete={canDelete}
              isBusy={busyTransactionIds.has(transaction.id)}
              onEdit={() => onEdit(transaction)}
              onDelete={() => onDelete([transaction])}
            />
          </span>
        )
      },
    }),
  ])
}

const SKELETON_WIDTHS = [
  {
    title: "w-44",
    detail: "w-20",
    method: "w-24",
    date: "w-16",
    amount: "w-24",
  },
  {
    title: "w-32",
    detail: "w-16",
    method: "w-16",
    date: "w-16",
    amount: "w-20",
  },
  {
    title: "w-52",
    detail: "w-24",
    method: "w-20",
    date: "w-14",
    amount: "w-24",
  },
  {
    title: "w-36",
    detail: "w-20",
    method: "w-24",
    date: "w-16",
    amount: "w-16",
  },
  {
    title: "w-40",
    detail: "w-16",
    method: "w-16",
    date: "w-14",
    amount: "w-20",
  },
  {
    title: "w-28",
    detail: "w-24",
    method: "w-20",
    date: "w-16",
    amount: "w-24",
  },
]

export function FinancesSkeletonRows({
  showActions = true,
}: {
  showActions?: boolean
}) {
  return SKELETON_WIDTHS.map((widths, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell className={cn("py-3", financesColumnClassName.select)}>
        <Skeleton className="size-4 rounded-[4px]" />
      </TableCell>
      <TableCell className={cn("py-3", financesColumnClassName.transaction)}>
        <div className="flex items-center gap-3">
          <Skeleton className="size-8 shrink-0 rounded-md" />
          <div className="flex h-9 flex-col justify-center gap-1.5">
            <Skeleton className={cn("h-3.5", widths.title)} />
            <Skeleton className={cn("h-3", widths.detail)} />
          </div>
        </div>
      </TableCell>
      <TableCell className={cn("py-3", financesColumnClassName.method)}>
        <Skeleton className={cn("h-3.5", widths.method)} />
      </TableCell>
      <TableCell className={cn("py-3", financesColumnClassName.date)}>
        <Skeleton className={cn("h-3.5", widths.date)} />
      </TableCell>
      <TableCell className={cn("py-3", financesColumnClassName.amount)}>
        <Skeleton className={cn("ml-auto h-3.5", widths.amount)} />
      </TableCell>
      {showActions ? (
        <TableCell className={cn("py-3", financesColumnClassName.actions)}>
          <SkeletonRowMenu />
        </TableCell>
      ) : null}
    </TableRow>
  ))
}
