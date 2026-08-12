"use client"

import { useState } from "react"
import { LogOutIcon, MoreHorizontalIcon, TrashIcon } from "lucide-react"
import { toast } from "sonner"

import { hasOwnerRole } from "@/lib/auth/role-can"
import type {
  OrganizationMember,
  OrganizationPermissions,
} from "@/server/organizations/organization-schema"
import { Button } from "@/components/ui/button"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

type MemberRowActionsProps = {
  member: OrganizationMember
  permissions: OrganizationPermissions
  onRemove: (memberId: string, onSuccess: () => void) => void
  onLeave: (onSuccess: () => void) => void
  isRemoving: boolean
  isLeaving: boolean
}

export function MemberRowActions({
  member,
  permissions,
  onRemove,
  onLeave,
  isRemoving,
  isLeaving,
}: MemberRowActionsProps) {
  const [removeOpen, setRemoveOpen] = useState(false)
  const [leaveOpen, setLeaveOpen] = useState(false)

  const isSelf = member.id === permissions.currentMemberId
  const isOwner = hasOwnerRole(member.role)

  const canRemove = permissions.canRemoveMember && !isOwner && !isSelf
  const canLeave = isSelf && !isOwner

  if (!canRemove && !canLeave) {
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
              aria-label={`Ações para ${member.user.name}`}
              className="text-muted-foreground"
            >
              <MoreHorizontalIcon />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            {canRemove ? (
              <DropdownMenuItem
                variant="destructive"
                onClick={() => setRemoveOpen(true)}
              >
                <TrashIcon />
                Remover membro
              </DropdownMenuItem>
            ) : null}
            {canLeave ? (
              <DropdownMenuItem
                variant="destructive"
                onClick={() => setLeaveOpen(true)}
              >
                <LogOutIcon />
                Sair da organização
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <CustomAlertDialog
        open={removeOpen}
        onOpenChange={setRemoveOpen}
        title="Remover membro?"
        description={`${member.user.name} perderá o acesso a esta organização.`}
        confirmLabel="Remover membro"
        pendingLabel="Removendo..."
        isPending={isRemoving}
        onConfirm={() =>
          onRemove(member.id, () => {
            toast.success(`${member.user.name} foi removido da organização`)
            setRemoveOpen(false)
          })
        }
      />

      <CustomAlertDialog
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
        title="Sair da organização?"
        description="Você perderá o acesso a esta organização. Para voltar, será necessário um novo convite."
        confirmLabel="Sair da organização"
        pendingLabel="Saindo..."
        isPending={isLeaving}
        onConfirm={() => onLeave(() => setLeaveOpen(false))}
      />
    </>
  )
}
