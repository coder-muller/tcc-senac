"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { StarIcon } from "lucide-react"

import type { CategoryListItem } from "@/server/categories/category-schema"
import { listTableFeatures } from "@/components/protected/list/list-table-features"
import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"

import { CategoryRowActions } from "./category-row-actions"

const columnHelper = createColumnHelper<
  typeof listTableFeatures,
  CategoryListItem
>()

const SKELETON_ROWS = 5

export const categoriesColumnClassName: Record<string, string> = {
  name: "min-w-48 md:w-[64%]",
  actions: "w-14 pr-3 text-right",
}

export type CategoriesColumnsProps = {
  canUpdate: boolean
  canDelete: boolean
  deletingCategoryId: string | null
  settingDefaultCategoryId: string | null
  onEdit: (category: CategoryListItem) => void
  onSetDefault: (categoryId: string) => Promise<void>
  onDelete: (categoryId: string) => Promise<void>
}

export function buildCategoriesColumns({
  canUpdate,
  canDelete,
  deletingCategoryId,
  settingDefaultCategoryId,
  onEdit,
  onSetDefault,
  onDelete,
}: CategoriesColumnsProps) {
  return columnHelper.columns([
    columnHelper.accessor("name", {
      header: "Nome",
      cell: ({ row }) => {
        const category = row.original

        return (
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate font-medium">{category.name}</span>
            {category.isDefault ? (
              <StarIcon
                aria-label="Padrão"
                className="size-3.5 shrink-0 fill-current text-muted-foreground"
              />
            ) : null}
          </div>
        )
      },
    }),
    columnHelper.display({
      id: "actions",
      cell: ({ row }) => {
        const category = row.original

        if (!canUpdate && !canDelete) {
          return null
        }

        return (
          // Shown by default; hidden until hover only where hovering
          // exists, so touch keeps it.
          <span className="inline-flex opacity-100 transition-opacity duration-150 group-focus-within/row:opacity-100 group-hover/row:opacity-100 has-aria-expanded:opacity-100 [@media(hover:hover)]:opacity-0">
            <CategoryRowActions
              category={category}
              canUpdate={canUpdate}
              canDelete={canDelete}
              onEdit={onEdit}
              onSetDefault={onSetDefault}
              onDelete={onDelete}
              isDeleting={deletingCategoryId === category.id}
              isSettingDefault={settingDefaultCategoryId === category.id}
            />
          </span>
        )
      },
    }),
  ])
}

export function CategoriesSkeletonRows({
  showActions = true,
}: {
  showActions?: boolean
}) {
  return Array.from({ length: SKELETON_ROWS }, (_, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell className={categoriesColumnClassName.name}>
        <Skeleton className="h-3.5 w-36" />
      </TableCell>
      {showActions ? (
        <TableCell className={categoriesColumnClassName.actions} />
      ) : null}
    </TableRow>
  ))
}
