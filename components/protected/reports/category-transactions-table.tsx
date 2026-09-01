"use client"

import type { TransactionListItem } from "@/server/transactions/transaction-schema"
import { formatBRL } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import { formatTransactionDate } from "@/components/protected/finances/transaction-format"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

type CategoryTransactionsTableProps = {
  transactions: TransactionListItem[]
  /** Only "Outras" and "Sem categoria" mix categories worth telling apart. */
  showCategory: boolean
  type: "INCOME" | "EXPENSE"
}

export function CategoryTransactionsTable({
  transactions,
  showCategory,
  type,
}: CategoryTransactionsTableProps) {
  const amountClassName = cn(
    "font-medium tabular-nums",
    type === "EXPENSE" && "text-destructive"
  )

  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="px-4 text-muted-foreground">
                Descrição
              </TableHead>
              <TableHead className="px-4 text-muted-foreground">Data</TableHead>
              <TableHead className="px-4 text-right text-muted-foreground">
                Valor
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((transaction) => (
              <TableRow key={transaction.id} className="hover:bg-transparent">
                <TableCell className="px-4 py-3">
                  <div className="flex max-w-md min-w-0 flex-col gap-0.5">
                    <p className="truncate text-sm font-medium">
                      {transaction.description}
                    </p>
                    {showCategory ? (
                      <p className="truncate text-xs text-muted-foreground">
                        {transaction.categoryName ?? "Sem categoria"}
                      </p>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="px-4 py-3">
                  <span className="text-muted-foreground tabular-nums">
                    {formatTransactionDate(transaction.occurredOn)}
                  </span>
                </TableCell>
                <TableCell className="px-4 py-3 text-right">
                  <span className={amountClassName}>
                    {formatBRL(transaction.amount)}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="md:hidden">
        {transactions.map((transaction, index) => (
          <li
            key={transaction.id}
            className={cn(
              "flex min-h-11 items-center gap-3 px-4 py-3",
              index < transactions.length - 1 && "border-b"
            )}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="truncate text-sm font-medium">
                {transaction.description}
              </p>
              <p className="truncate text-xs text-muted-foreground tabular-nums">
                {formatTransactionDate(transaction.occurredOn)}
                {showCategory
                  ? ` · ${transaction.categoryName ?? "Sem categoria"}`
                  : ""}
              </p>
            </div>
            <span className={cn(amountClassName, "shrink-0 text-sm")}>
              {formatBRL(transaction.amount)}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
