"use client"

import * as React from "react"
import type { RowSelectionState } from "@tanstack/react-table"

import type { CategoryListItem } from "@/server/categories/category-schema"
import { ListTable } from "@/components/protected/list/list-table"
import type { RowMotion } from "@/components/protected/list/use-row-motion"

import {
  CategoriesSkeletonRows,
  buildCategoriesColumns,
  categoriesColumnClassName,
} from "./categories-columns"

export type CategoriesTableProps = {
  categories: CategoryListItem[] | undefined
  isLoading: boolean
  isFetching: boolean
  canUpdate: boolean
  canDelete: boolean
  deletingCategoryId: string | null
  settingDefaultCategoryId: string | null
  onEdit: (category: CategoryListItem) => void
  onSetDefault: (categoryId: string) => Promise<void>
  onDelete: (categoryId: string) => Promise<void>
  rowSelection: RowSelectionState
  onRowSelectionChange: React.Dispatch<React.SetStateAction<RowSelectionState>>
  emptyState: React.ReactNode
  motion: { motionOf: (id: string) => RowMotion | undefined }
  rowClassName?: (category: CategoryListItem) => string | undefined
  footer?: React.ReactNode
}

export function CategoriesTable({
  categories,
  isLoading,
  isFetching,
  canUpdate,
  canDelete,
  deletingCategoryId,
  settingDefaultCategoryId,
  onEdit,
  onSetDefault,
  onDelete,
  rowSelection,
  onRowSelectionChange,
  emptyState,
  motion,
  rowClassName,
  footer,
}: CategoriesTableProps) {
  const columns = React.useMemo(
    () =>
      buildCategoriesColumns({
        canUpdate,
        canDelete,
        deletingCategoryId,
        settingDefaultCategoryId,
        onEdit,
        onSetDefault,
        onDelete,
      }),
    [
      canDelete,
      canUpdate,
      deletingCategoryId,
      onDelete,
      onEdit,
      onSetDefault,
      settingDefaultCategoryId,
    ]
  )

  const showActions = canUpdate || canDelete

  return (
    <ListTable
      columns={columns}
      data={categories}
      getRowId={(category) => category.id}
      isLoading={isLoading}
      isFetching={isFetching}
      rowSelection={rowSelection}
      onRowSelectionChange={onRowSelectionChange}
      // A category with money on it is refused by the server; keeping it
      // out of the selection keeps the batch honest.
      enableRowSelection={(row) => canDelete && !row.original.hasTransactions}
      columnClassName={categoriesColumnClassName}
      hiddenColumnIds={showActions ? [] : ["actions"]}
      skeletonRows={<CategoriesSkeletonRows showActions={showActions} />}
      emptyState={emptyState}
      rowMotion={motion}
      rowClassName={rowClassName}
      footer={footer}
    />
  )
}
