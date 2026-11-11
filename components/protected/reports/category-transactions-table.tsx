"use client"

import * as React from "react"

import type { TransactionType } from "@/lib/db/schema"
import type { TransactionListItem } from "@/server/transactions/transaction-schema"
import { ListTable } from "@/components/protected/list/list-table"
import { useRowMotion } from "@/components/protected/list/use-row-motion"

import {
  buildCategoryTransactionsColumns,
  CategoryTransactionsSkeletonRows,
  categoryTransactionsColumnClassName,
} from "./category-transactions-columns"

const getTransactionId = (transaction: TransactionListItem) => transaction.id

type CategoryTransactionsTableProps = {
  transactions: TransactionListItem[] | undefined
  isLoading: boolean
  isFetching: boolean
  /** Only "Outras" and "Sem categoria" mix categories worth telling apart. */
  showCategory: boolean
  type: TransactionType
  emptyState: React.ReactNode
  /** Resets row motion when the category or period changes. */
  selection: string
  footer?: React.ReactNode
}

export function CategoryTransactionsTable({
  transactions,
  isLoading,
  isFetching,
  showCategory,
  type,
  emptyState,
  selection,
  footer,
}: CategoryTransactionsTableProps) {
  const columns = React.useMemo(
    () => buildCategoryTransactionsColumns({ showCategory, type }),
    [showCategory, type]
  )

  const motion = useRowMotion(transactions, getTransactionId, selection)

  return (
    <ListTable
      columns={columns}
      data={motion.rows}
      getRowId={getTransactionId}
      isLoading={isLoading}
      isFetching={isFetching}
      rowSelection={{}}
      onRowSelectionChange={() => {}}
      enableRowSelection={false}
      columnClassName={categoryTransactionsColumnClassName}
      skeletonRows={<CategoryTransactionsSkeletonRows />}
      emptyState={emptyState}
      rowMotion={motion}
      footer={footer}
      rowClassName={() => "hover:bg-transparent"}
    />
  )
}
