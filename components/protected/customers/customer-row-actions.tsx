"use client"

import { useState } from "react"
import { MoreHorizontalIcon, PencilIcon, TrashIcon } from "lucide-react"

import type { Customer } from "@/lib/db/schema"
import { cn } from "@/lib/utils"
import type { CustomerListItem } from "@/server/customers/customer-schema"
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

type CustomerRowActionsProps = {
  customer: CustomerListItem
  canUpdate: boolean
  canDelete: boolean
  onEdit: (customer: Customer) => void
  onDelete: (customerId: string) => Promise<void>
  isDeleting: boolean
}

export function CustomerRowActions({
  customer,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  isDeleting,
}: CustomerRowActionsProps) {
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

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
              aria-label={`Ações para ${customer.name}`}
              className={cn(
                "text-muted-foreground transition-opacity duration-150",
                menuOpen
                  ? "opacity-100"
                  : "md:pointer-events-none md:opacity-0 md:group-hover/row:pointer-events-auto md:group-hover/row:opacity-100 md:focus-visible:pointer-events-auto md:focus-visible:opacity-100"
              )}
            >
              <MoreHorizontalIcon />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            {canUpdate ? (
              <DropdownMenuItem onClick={() => onEdit(customer)}>
                <PencilIcon />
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
                {isDeleting ? <Spinner /> : <TrashIcon />}
                {isDeleting ? "Excluindo..." : "Excluir"}
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <CustomAlertDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        {...(customer.hasDocuments
          ? {
              tone: "acknowledge" as const,
              title: "Não é possível excluir",
              description:
                "Este cliente tem documentos vinculados. Exclua os documentos na ficha do cliente antes de tentar excluir.",
            }
          : {
              title: "Excluir cliente?",
              description: (
                <>
                  Essa ação remove{" "}
                  <span className="font-medium text-foreground">
                    {customer.name}
                  </span>{" "}
                  de forma permanente.
                </>
              ),
              confirmation: customer.name,
              confirmLabel: "Excluir cliente",
              isPending: isDeleting,
              pendingLabel: "Excluindo...",
              onConfirm: () => {
                void (async () => {
                  try {
                    await onDelete(customer.id)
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
