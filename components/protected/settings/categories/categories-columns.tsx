"use client"

import { createColumnHelper } from "@tanstack/react-table"

import { cn } from "@/lib/utils"
import type { CategoryListItem } from "@/server/categories/category-schema"
import { selectColumnDef } from "@/components/protected/list/list-select-column"
import { listTableFeatures } from "@/components/protected/list/list-table-features"
import { Badge } from "@/components/ui/badge"
import { SkeletonRowMenu } from "@/components/protected/list/row-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

import { CategoryRowActions } from "./category-row-actions"

const columnHelper = createColumnHelper<
  typeof listTableFeatures,
  CategoryListItem
>()

// The badge says which category is the default without saying what that
// decides; the hover does.
const DEFAULT_CATEGORY_HINT =
  "Recebimentos de pagamentos entram nesta categoria quando nenhuma outra é escolhida."

export const categoriesColumnClassName: Record<string, string> = {
  select: "w-10 pr-0 pl-4",
  name: "min-w-48 md:w-[64%]",
  transactions: "w-[24%] whitespace-nowrap text-right",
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
    columnHelper.display(
      selectColumnDef<CategoryListItem>({
        canSelect: canDelete,
        allLabel: "Selecionar todas as categorias carregadas",
        rowLabel: (category) => `Selecionar ${category.name}`,
      })
    ),
    columnHelper.accessor("name", {
      header: "Nome",
      cell: ({ row }) => {
        const category = row.original

        return (
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate font-medium">{category.name}</span>
            {category.isDefault ? (
              <Tooltip>
                <TooltipTrigger
                  render={<Badge variant="secondary" className="shrink-0" />}
                >
                  Padrão
                  <span className="sr-only">{DEFAULT_CATEGORY_HINT}</span>
                </TooltipTrigger>
                <TooltipContent>{DEFAULT_CATEGORY_HINT}</TooltipContent>
              </Tooltip>
            ) : null}
          </div>
        )
      },
    }),
    columnHelper.accessor("transactionCount", {
      id: "transactions",
      header: "Transações",
      cell: ({ getValue }) => {
        const count = getValue()

        return (
          <span
            className={cn(
              "tabular-nums",
              count === 0 && "text-muted-foreground"
            )}
          >
            {count}
          </span>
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

// Varied bar widths so the placeholder reads as rows of different content.
const SKELETON_NAME_WIDTHS = ["w-36", "w-28", "w-44", "w-32", "w-24", "w-40"]

export function CategoriesSkeletonRows({
  showActions = true,
}: {
  showActions?: boolean
}) {
  return SKELETON_NAME_WIDTHS.map((nameWidth, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell className={cn("py-3", categoriesColumnClassName.select)}>
        <Skeleton className="size-4 rounded-[4px]" />
      </TableCell>
      <TableCell className={cn("py-3", categoriesColumnClassName.name)}>
        <div className="flex h-5 items-center">
          <Skeleton className={cn("h-3.5", nameWidth)} />
        </div>
      </TableCell>
      <TableCell className={cn("py-3", categoriesColumnClassName.transactions)}>
        <div className="flex h-5 items-center justify-end">
          <Skeleton className="h-3.5 w-8" />
        </div>
      </TableCell>
      {showActions ? (
        <TableCell className={cn("py-3", categoriesColumnClassName.actions)}>
          <SkeletonRowMenu />
        </TableCell>
      ) : null}
    </TableRow>
  ))
}
