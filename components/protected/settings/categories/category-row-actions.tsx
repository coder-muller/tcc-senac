"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import type { CategoryListItem } from "@/server/categories/category-schema"
import { Button } from "@/components/ui/button"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Spinner } from "@/components/ui/spinner"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  MoreHorizontalCircle01Icon,
  EditIcon,
  StarIcon,
  DeleteIcon,
} from "@hugeicons/core-free-icons"

type CategoryRowActionsProps = {
  category: CategoryListItem
  canUpdate: boolean
  canDelete: boolean
  onEdit: (category: CategoryListItem) => void
  onSetDefault: (categoryId: string) => Promise<void>
  onDelete: (categoryId: string) => Promise<void>
  isDeleting: boolean
  isSettingDefault: boolean
}

export function CategoryRowActions({
  category,
  canUpdate,
  canDelete,
  onEdit,
  onSetDefault,
  onDelete,
  isDeleting,
  isSettingDefault,
}: CategoryRowActionsProps) {
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const showSetDefault = canUpdate && !category.isDefault

  if (!canUpdate && !canDelete) {
    return null
  }

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Ações para ${category.name}`}
              className={cn(
                "text-muted-foreground transition-opacity duration-150",
                menuOpen
                  ? "opacity-100"
                  : "md:pointer-events-none md:opacity-0 md:group-hover/row:pointer-events-auto md:group-hover/row:opacity-100 md:focus-visible:pointer-events-auto md:focus-visible:opacity-100"
              )}
            >
              <HugeiconsIcon
                icon={MoreHorizontalCircle01Icon}
                strokeWidth={2}
              />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            {showSetDefault ? (
              <DropdownMenuItem
                disabled={isSettingDefault}
                onClick={() => {
                  void onSetDefault(category.id)
                }}
              >
                {isSettingDefault ? (
                  <Spinner />
                ) : (
                  <HugeiconsIcon icon={StarIcon} strokeWidth={2} />
                )}
                Marcar como padrão
              </DropdownMenuItem>
            ) : null}
            {canUpdate ? (
              <DropdownMenuItem onClick={() => onEdit(category)}>
                <HugeiconsIcon icon={EditIcon} strokeWidth={2} />
                Editar
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuGroup>
          {canDelete ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={isDeleting}
                onClick={() => setDeleteOpen(true)}
              >
                {isDeleting ? (
                  <Spinner />
                ) : (
                  <HugeiconsIcon icon={DeleteIcon} strokeWidth={2} />
                )}
                {isDeleting ? "Excluindo..." : "Excluir"}
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <CustomAlertDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        {...(category.hasTransactions
          ? {
              tone: "acknowledge" as const,
              title: "Não é possível excluir",
              description:
                category.transactionCount === 1
                  ? "Esta categoria está vinculada a 1 transação. Desvincule-a nas transações antes de excluir."
                  : `Esta categoria está vinculada a ${category.transactionCount} transações. Desvincule-as nas transações antes de excluir.`,
            }
          : {
              title: "Excluir categoria?",
              description: (
                <>
                  Essa ação remove{" "}
                  <span className="font-medium text-foreground">
                    {category.name}
                  </span>{" "}
                  de forma permanente.
                </>
              ),
              confirmation: category.name,
              confirmLabel: "Excluir categoria",
              isPending: isDeleting,
              pendingLabel: "Excluindo...",
              onConfirm: () => {
                void (async () => {
                  try {
                    await onDelete(category.id)
                    setDeleteOpen(false)
                  } catch {
                    // Keep the dialog open so the user can retry.
                  }
                })()
              },
            })}
      />
    </>
  )
}
