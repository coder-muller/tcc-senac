"use client"

import { useState } from "react"
import { MoreHorizontalIcon, TrashIcon } from "lucide-react"
import { toast } from "sonner"

import type { AdminOrganizationListItem } from "@/server/admin/admin-schema"
import { Button } from "@/components/ui/button"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

type AdminOrganizationRowActionsProps = {
  organization: AdminOrganizationListItem
  onDelete: (organizationId: string, onSuccess: () => void) => void
  isDeleting: boolean
}

export function AdminOrganizationRowActions({
  organization,
  onDelete,
  isDeleting,
}: AdminOrganizationRowActionsProps) {
  const [deleteOpen, setDeleteOpen] = useState(false)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Ações para ${organization.name}`}
              className="text-muted-foreground"
            >
              <MoreHorizontalIcon />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuItem
              variant="destructive"
              onClick={() => setDeleteOpen(true)}
            >
              <TrashIcon />
              Excluir organização
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <CustomAlertDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Excluir organização?"
        description={`${organization.name} e todos os dados associados serão excluídos. Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir organização"
        pendingLabel="Excluindo..."
        isPending={isDeleting}
        onConfirm={() =>
          onDelete(organization.id, () => {
            toast.success(`${organization.name} foi excluída`)
            setDeleteOpen(false)
          })
        }
      />
    </>
  )
}
