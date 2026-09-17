"use client"

import { createColumnHelper } from "@tanstack/react-table"

import type { TransactionType } from "@/lib/db/schema"
import { formatBRL } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import type { TransactionListItem } from "@/server/transactions/transaction-schema"
import { formatTransactionDate } from "@/components/protected/finances/transaction-format"
import { listTableFeatures } from "@/components/protected/list/list-table-features"
import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"

const columnHelper = createColumnHelper<
  typeof listTableFeatures,
  TransactionListItem
>()

const SKELETON_ROWS = 5

export const categoryTransactionsColumnClassName: Record<string, string> = {
  description: "min-w-48 pl-4 md:w-[56%]",
  date: "hidden w-[22%] md:table-cell whitespace-nowrap",
  amount: "w-[22%] pr-4 whitespace-nowrap text-right",
}

export type CategoryTransactionsColumnsProps = {
  showCategory: boolean
  type: TransactionType
}

export function buildCategoryTransactionsColumns({
  showCategory,
  type,
}: CategoryTransactionsColumnsProps) {
  return columnHelper.columns([
    columnHelper.accessor("description", {
      header: "Descrição",
      cell: ({ row }) => {
        const transaction = row.original
        const categoryLabel = transaction.categoryName ?? "Sem categoria"

        return (
          <div className="flex h-9 min-w-0 flex-col justify-center">
            <span className="block truncate font-medium text-foreground">
              {transaction.description}
            </span>
            <span className="block truncate text-xs text-muted-foreground tabular-nums md:hidden">
              {formatTransactionDate(transaction.occurredOn)}
              {showCategory ? ` · ${categoryLabel}` : ""}
            </span>
            {showCategory ? (
              <span className="hidden truncate text-xs text-muted-foreground tabular-nums md:block">
                {categoryLabel}
              </span>
            ) : null}
          </div>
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
            type === "EXPENSE" && "text-destructive"
          )}
        >
          {formatBRL(row.original.amount)}
        </span>
      ),
    }),
  ])
}

export function CategoryTransactionsSkeletonRows() {
  return Array.from({ length: SKELETON_ROWS }, (_, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell className={categoryTransactionsColumnClassName.description}>
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-3 w-24" />
        </div>
      </TableCell>
      <TableCell className={categoryTransactionsColumnClassName.date}>
        <Skeleton className="h-3.5 w-16" />
      </TableCell>
      <TableCell className={categoryTransactionsColumnClassName.amount}>
        <Skeleton className="ml-auto h-3.5 w-20" />
      </TableCell>
    </TableRow>
  ))
}
