"use client"

import * as React from "react"

import type { TransactionType } from "@/lib/db/schema"
import type { TransactionListItem } from "@/server/transactions/transaction-schema"
import { ListTable } from "@/components/protected/list/list-table"

import {
  buildCategoryTransactionsColumns,
  CategoryTransactionsSkeletonRows,
  categoryTransactionsColumnClassName,
} from "./category-transactions-columns"

type CategoryTransactionsTableProps = {
  transactions: TransactionListItem[] | undefined
  isLoading: boolean
  isFetching: boolean
  /** Only "Outras" and "Sem categoria" mix categories worth telling apart. */
  showCategory: boolean
  type: TransactionType
  emptyState: React.ReactNode
}

export function CategoryTransactionsTable({
  transactions,
  isLoading,
  isFetching,
  showCategory,
  type,
  emptyState,
}: CategoryTransactionsTableProps) {
  const columns = React.useMemo(
    () => buildCategoryTransactionsColumns({ showCategory, type }),
    [showCategory, type]
  )

  return (
    <ListTable
      columns={columns}
      data={transactions}
      getRowId={(transaction) => transaction.id}
      isLoading={isLoading}
      isFetching={isFetching}
      rowSelection={{}}
      onRowSelectionChange={() => {}}
      enableRowSelection={false}
      columnClassName={categoryTransactionsColumnClassName}
      skeletonRows={<CategoryTransactionsSkeletonRows />}
      emptyState={emptyState}
      rowClassName={() => "hover:bg-transparent"}
    />
  )
}
