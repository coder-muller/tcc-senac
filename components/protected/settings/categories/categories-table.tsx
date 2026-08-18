"use client"

import { StarIcon } from "lucide-react"

import type { CategoryListItem } from "@/server/categories/category-schema"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { CategoryRowActions } from "./category-row-actions"

type CategoriesTableProps = {
  categories: CategoryListItem[]
  canUpdate: boolean
  canDelete: boolean
  onEdit: (category: CategoryListItem) => void
  onSetDefault: (categoryId: string) => Promise<void>
  onDelete: (categoryId: string) => Promise<void>
  deletingCategoryId: string | null
  settingDefaultCategoryId: string | null
}

export function CategoriesTable({
  categories,
  canUpdate,
  canDelete,
  onEdit,
  onSetDefault,
  onDelete,
  deletingCategoryId,
  settingDefaultCategoryId,
}: CategoriesTableProps) {
  const showActions = canUpdate || canDelete

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="px-4 text-muted-foreground">Nome</TableHead>
          {showActions ? (
            <TableHead className="w-12 px-4">
              <span className="sr-only">Ações</span>
            </TableHead>
          ) : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {categories.map((category) => (
          <TableRow key={category.id} className="group/row">
            <TableCell className="px-4 py-3">
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-sm font-medium">
                  {category.name}
                </span>
                {category.isDefault ? (
                  <StarIcon
                    aria-label="Padrão"
                    className="size-3.5 shrink-0 fill-current text-muted-foreground"
                  />
                ) : null}
              </div>
            </TableCell>
            {showActions ? (
              <TableCell className="w-12 px-4 py-3 text-right">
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
              </TableCell>
            ) : null}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
