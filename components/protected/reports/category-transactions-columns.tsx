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

const SKELETON_WIDTHS = [
  { title: "w-40", detail: "w-24", date: "w-16", amount: "w-20" },
  { title: "w-32", detail: "w-28", date: "w-14", amount: "w-16" },
  { title: "w-48", detail: "w-20", date: "w-16", amount: "w-24" },
  { title: "w-36", detail: "w-24", date: "w-12", amount: "w-20" },
  { title: "w-44", detail: "w-16", date: "w-16", amount: "w-16" },
  { title: "w-28", detail: "w-24", date: "w-14", amount: "w-20" },
]

export function CategoryTransactionsSkeletonRows() {
  return SKELETON_WIDTHS.map((widths, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell
        className={cn("py-3", categoryTransactionsColumnClassName.description)}
      >
        <div className="flex h-9 flex-col justify-center gap-1.5">
          <Skeleton className={cn("h-3.5", widths.title)} />
          <Skeleton className={cn("h-3", widths.detail)} />
        </div>
      </TableCell>
      <TableCell
        className={cn("py-3", categoryTransactionsColumnClassName.date)}
      >
        <Skeleton className={cn("h-3.5", widths.date)} />
      </TableCell>
      <TableCell
        className={cn("py-3", categoryTransactionsColumnClassName.amount)}
      >
        <Skeleton className={cn("ml-auto h-3.5", widths.amount)} />
      </TableCell>
    </TableRow>
  ))
}
