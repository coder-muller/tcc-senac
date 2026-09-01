"use client"

import { XIcon } from "lucide-react"

import type { TransactionType } from "@/lib/db/schema"
import type { TransactionListItem } from "@/server/transactions/transaction-schema"
import { cn } from "@/lib/utils"
import { CustomersPagination } from "@/components/protected/customers/customers-pagination"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

import { CategoryTransactionsTable } from "./category-transactions-table"
import { ReportsErrorState } from "./error-state"

function transactionCountLabel(count: number) {
  return count === 1 ? "1 transação" : `${count} transações`
}

function CategoryTransactionsSkeleton() {
  return (
    <div className="flex flex-col">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className={cn(
            "flex items-center justify-between gap-4 px-4 py-3.5",
            index < 3 && "border-b"
          )}
        >
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </div>
  )
}

type CategoryTransactionsPanelProps = {
  label: string
  color: string
  type: TransactionType
  showCategory: boolean
  transactions: TransactionListItem[]
  total: number
  isLoading: boolean
  isFetching: boolean
  /** The rows on screen still belong to the previous category or period. */
  isStale: boolean
  hasError: boolean
  onRetry: () => void
  page: number
  limit: number
  hasNextPage: boolean
  hasPreviousPage: boolean
  onPageChange: (page: number) => void
  onClose: () => void
}

export function CategoryTransactionsPanel({
  label,
  color,
  type,
  showCategory,
  transactions,
  total,
  isLoading,
  isFetching,
  isStale,
  hasError,
  onRetry,
  page,
  limit,
  hasNextPage,
  hasPreviousPage,
  onPageChange,
  onClose,
}: CategoryTransactionsPanelProps) {
  const isEmpty = !isLoading && !hasError && transactions.length === 0

  return (
    <section
      aria-label={`Transações de ${label}`}
      aria-busy={isLoading || isStale}
      className="flex flex-col gap-4 border-t pt-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: color }}
            />
            <p className="min-w-0 truncate text-sm font-medium">{label}</p>
          </div>
          <p className="text-sm text-muted-foreground tabular-nums">
            {isLoading || isStale
              ? "Carregando…"
              : transactionCountLabel(total)}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Fechar detalhes da categoria"
          aria-keyshortcuts="Escape"
          onClick={onClose}
        >
          <XIcon />
        </Button>
      </div>

      {hasError ? (
        <ReportsErrorState
          className="min-h-[180px]"
          title="Não foi possível carregar as transações"
          onRetry={onRetry}
        />
      ) : null}

      {isEmpty ? (
        <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
          Nenhuma transação nesta categoria no período selecionado.
        </p>
      ) : null}

      {!hasError && !isEmpty ? (
        <div
          className={cn(
            "overflow-hidden rounded-lg border",
            isFetching && !isLoading && "animate-pulse"
          )}
        >
          {isLoading ? (
            <CategoryTransactionsSkeleton />
          ) : (
            <CategoryTransactionsTable
              transactions={transactions}
              showCategory={showCategory}
              type={type}
            />
          )}

          <CustomersPagination
            page={page}
            limit={limit}
            total={total}
            onPageChange={onPageChange}
            hasPreviousPage={hasPreviousPage}
            hasNextPage={hasNextPage}
            itemLabel="transações"
          />
        </div>
      ) : null}
    </section>
  )
}
