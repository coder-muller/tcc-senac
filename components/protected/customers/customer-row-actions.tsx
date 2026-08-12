"use client"

import { useState } from "react"
import { MoreHorizontalIcon, PencilIcon, TrashIcon } from "lucide-react"

import type { Customer } from "@/lib/db/schema"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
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
  customer: Customer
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

  if (!canUpdate && !canDelete) {
    return null
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Ações para ${customer.name}`}
              className="text-muted-foreground"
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

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir cliente?</AlertDialogTitle>
            <AlertDialogDescription>
              Essa ação remove{" "}
              <span className="font-medium text-foreground">
                {customer.name}
              </span>{" "}
              de forma permanente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={async (event) => {
                event.preventDefault()
                try {
                  await onDelete(customer.id)
                  setDeleteOpen(false)
                } catch {
                  // Keep the dialog open so the user can retry.
                }
              }}
            >
              {isDeleting ? (
                <Spinner />
              ) : (
                <TrashIcon data-icon="inline-start" />
              )}
              {isDeleting ? "Excluindo..." : "Excluir cliente"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
