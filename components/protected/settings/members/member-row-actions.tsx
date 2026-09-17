"use client"

import { useState } from "react"
import { LogOutIcon, MoreHorizontalIcon, TrashIcon } from "lucide-react"

import { hasOwnerRole } from "@/lib/auth/role-can"
import type {
  OrganizationMember,
  UpdateMemberRoleInput,
} from "@/server/organizations/organization-schema"
import { Button } from "@/components/ui/button"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import { assignableRoles } from "./utils"

export function isProtectedMember(
  member: OrganizationMember,
  currentMemberId: string
) {
  return hasOwnerRole(member.role) || member.id === currentMemberId
}

export function getMemberRowActionFlags({
  member,
  currentMemberId,
  canUpdateRole,
  canRemoveMember,
}: {
  member: OrganizationMember
  currentMemberId: string
  canUpdateRole: boolean
  canRemoveMember: boolean
}) {
  const isSelf = member.id === currentMemberId
  const isOwner = hasOwnerRole(member.role)

  return {
    canChangeRole: canUpdateRole && !isOwner && !isSelf,
    canRemove: canRemoveMember && !isOwner && !isSelf,
    canLeave: isSelf && !isOwner,
  }
}

type MemberRowActionsProps = {
  member: OrganizationMember
  currentMemberId: string
  canUpdateRole: boolean
  canRemoveMember: boolean
  isBusy: boolean
  isLeaving: boolean
  onChangeRole: (role: UpdateMemberRoleInput["role"]) => void
  onRemove: () => void
  onLeave: () => void
}

export function MemberRowActions({
  member,
  currentMemberId,
  canUpdateRole,
  canRemoveMember,
  isBusy,
  isLeaving,
  onChangeRole,
  onRemove,
  onLeave,
}: MemberRowActionsProps) {
  const [leaveOpen, setLeaveOpen] = useState(false)
  const { canChangeRole, canRemove, canLeave } = getMemberRowActionFlags({
    member,
    currentMemberId,
    canUpdateRole,
    canRemoveMember,
  })

  if (!canChangeRole && !canRemove && !canLeave) {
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
              disabled={isBusy}
              className="text-muted-foreground hover:text-foreground"
            />
          }
        >
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {canChangeRole ? (
            <DropdownMenuGroup>
              <DropdownMenuLabel>Papel</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={member.role}
                onValueChange={(value) => {
                  if (value !== "admin" && value !== "member") return
                  if (value === member.role) return
                  onChangeRole(value)
                }}
              >
                {assignableRoles.map((role) => (
                  <DropdownMenuRadioItem
                    key={role.value}
                    value={role.value}
                    closeOnClick
                  >
                    {role.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
          ) : null}

          {canChangeRole && (canRemove || canLeave) ? (
            <DropdownMenuSeparator />
          ) : null}

          {canRemove || canLeave ? (
            <DropdownMenuGroup>
              {canRemove ? (
                <DropdownMenuItem variant="destructive" onClick={onRemove}>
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
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <CustomAlertDialog
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
        title="Sair da organização?"
        description="Você perderá o acesso a esta organização. Para voltar, será necessário um novo convite."
        confirmLabel="Sair da organização"
        pendingLabel="Saindo..."
        isPending={isLeaving}
        onConfirm={onLeave}
      />
    </>
  )
}
