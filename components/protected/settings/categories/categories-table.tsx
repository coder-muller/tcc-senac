"use client"

import * as React from "react"

import type { CategoryListItem } from "@/server/categories/category-schema"
import { ListTable } from "@/components/protected/list/list-table"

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
  emptyState: React.ReactNode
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
  emptyState,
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
      rowSelection={{}}
      onRowSelectionChange={() => {}}
      enableRowSelection={false}
      columnClassName={categoriesColumnClassName}
      hiddenColumnIds={showActions ? [] : ["actions"]}
      skeletonRows={<CategoriesSkeletonRows showActions={showActions} />}
      emptyState={emptyState}
    />
  )
}
