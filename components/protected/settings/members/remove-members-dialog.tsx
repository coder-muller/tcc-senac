"use client"

import type { OrganizationMember } from "@/server/organizations/organization-schema"
import { DeleteItemsDialog } from "@/components/protected/list/delete-items-dialog"

// Each member leaves through its own server call, so the batch stays small.
const REMOVE_MEMBERS_MAX = 20

type RemoveMembersDialogProps = {
  members: OrganizationMember[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  isPending: boolean
}

export function RemoveMembersDialog({
  members,
  open,
  onOpenChange,
  onConfirm,
  isPending,
}: RemoveMembersDialogProps) {
  return (
    <DeleteItemsDialog
      items={members.map((member) => ({
        id: member.id,
        title: member.user.name,
        subtitle: member.user.email,
      }))}
      noun={["membro", "membros"]}
      description="As pessoas perdem o acesso a esta organização na hora. Elas podem ser convidadas de novo."
      verb="Remover"
      maxItems={REMOVE_MEMBERS_MAX}
      pendingLabel="Removendo..."
      open={open}
      onOpenChange={onOpenChange}
      onConfirm={onConfirm}
      isPending={isPending}
    />
  )
}
