"use client"

import type { TransactionType } from "@/lib/db/schema"
import type { TransactionListItem } from "@/server/transactions/transaction-schema"
import { ListCard } from "@/components/protected/list/list-card"
import { ListPagination } from "@/components/protected/list/list-pagination"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

import { CategoryTransactionsTable } from "./category-transactions-table"
import { ReportsErrorState } from "./error-state"
import { HugeiconsIcon } from "@hugeicons/react"
import { Cancel01Icon, Invoice01Icon } from "@hugeicons/core-free-icons"

function transactionCountLabel(count: number) {
  return count === 1 ? "1 transação" : `${count} transações`
}

const emptyState = (
  <Empty className="border-0 py-10">
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <HugeiconsIcon icon={Invoice01Icon} strokeWidth={2} />
      </EmptyMedia>
      <EmptyTitle className="text-base">Nenhuma transação</EmptyTitle>
      <EmptyDescription>
        Nenhuma transação nesta categoria no período selecionado.
      </EmptyDescription>
    </EmptyHeader>
  </Empty>
)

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
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
        </Button>
      </div>

      {hasError ? (
        <ReportsErrorState
          className="min-h-[180px]"
          title="Não foi possível carregar as transações"
          onRetry={onRetry}
        />
      ) : (
        // Card on card: a ring sinks into the same white, so this one carries
        // a real border instead.
        <ListCard className="border border-border shadow-none ring-0">
          <CategoryTransactionsTable
            transactions={transactions}
            isLoading={isLoading}
            isFetching={isFetching}
            showCategory={showCategory}
            type={type}
            emptyState={emptyState}
          />

          {transactions.length > 0 ? (
            <ListPagination
              page={page}
              limit={limit}
              total={total}
              onPageChange={onPageChange}
              hasPreviousPage={hasPreviousPage}
              hasNextPage={hasNextPage}
              isPlaceholder={isStale}
              itemLabel="transações"
            />
          ) : null}
        </ListCard>
      )}
    </section>
  )
}
