"use client"
import type { CustomerListItem } from "@/server/customers/customer-schema"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  MoreHorizontalCircle01Icon,
  EditIcon,
  DeleteIcon,
} from "@hugeicons/core-free-icons"

type CustomerRowActionsProps = {
  customer: CustomerListItem
  canUpdate: boolean
  canDelete: boolean
  isBusy: boolean
  onEdit: () => void
  onDelete: () => void
}

export function CustomerRowActions({
  customer,
  canUpdate,
  canDelete,
  isBusy,
  onEdit,
  onDelete,
}: CustomerRowActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Ações para ${customer.name}`}
            disabled={isBusy}
            className="text-muted-foreground hover:text-foreground"
          />
        }
      >
        <HugeiconsIcon icon={MoreHorizontalCircle01Icon} strokeWidth={2} />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-40">
        {canUpdate ? (
          <DropdownMenuItem onClick={onEdit}>
            <HugeiconsIcon icon={EditIcon} strokeWidth={2} />
            Editar
          </DropdownMenuItem>
        ) : null}

        {canUpdate && canDelete ? <DropdownMenuSeparator /> : null}

        {canDelete ? (
          <DropdownMenuItem variant="destructive" onClick={onDelete}>
            <HugeiconsIcon icon={DeleteIcon} strokeWidth={2} />
            Excluir
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
