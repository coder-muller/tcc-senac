"use client"

import type { CSSProperties } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { useInvitations, useMembers } from "@/hooks/use-members"
import { useOrganizationPermissions } from "@/hooks/use-organization-settings"

import { InvitationsList } from "./invitations-list"
import { InviteMemberDialog } from "./invite-member-dialog"
import { MembersList } from "./members-list"
import { getRoleLabel } from "./utils"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

export function MembersSettings() {
  const router = useRouter()
  const { data: permissions, isLoading: isLoadingPermissions } =
    useOrganizationPermissions()
  const canInvite = permissions?.canInvite ?? false
  const showInviteAction = isLoadingPermissions || canInvite

  const membersState = useMembers()
  const invitationsState = useInvitations({ enabled: canInvite })

  function handleMutationError(error: Error) {
    toast.error(error.message)
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="list-enter" style={enterStyle(1)}>
        <MembersList
          members={membersState.members}
          permissions={permissions}
          isLoading={membersState.isLoadingMembers}
          isFetching={membersState.isFetchingMembers}
          error={membersState.errorMembers}
          search={membersState.search}
          page={membersState.page}
          limit={membersState.limit}
          hasPreviousPage={membersState.hasPreviousPage}
          hasNextPage={membersState.hasNextPage}
          onSearchChange={membersState.handleSearchChange}
          onPageChange={membersState.handlePageChange}
          onRetry={() => void membersState.refetchMembers()}
          onChangeRole={(memberId, role) => {
            const member = membersState.members?.data.find(
              (item) => item.id === memberId
            )

            membersState.updateMemberRoleMutation.mutate(
              { memberId, role },
              {
                onSuccess: () => {
                  toast.success(
                    member
                      ? `Papel de ${member.user.name} alterado para ${getRoleLabel(role)}`
                      : "Papel atualizado"
                  )
                },
                onError: handleMutationError,
              }
            )
          }}
          onRemove={(memberId, onSuccess) =>
            membersState.removeMemberMutation.mutate(
              { memberId },
              { onSuccess, onError: handleMutationError }
            )
          }
          onLeave={(onSuccess) =>
            membersState.leaveOrganizationMutation.mutate(undefined, {
              onSuccess: () => {
                onSuccess()
                toast.success("Você saiu da organização")
                router.push("/dashboard")
                router.refresh()
              },
              onError: handleMutationError,
            })
          }
          isUpdatingRole={membersState.updateMemberRoleMutation.isPending}
          isRemoving={membersState.removeMemberMutation.isPending}
          isLeaving={membersState.leaveOrganizationMutation.isPending}
          headerAction={
            showInviteAction ? (
              <InviteMemberDialog
                disabled={isLoadingPermissions || !canInvite}
                onInvite={(input, onSuccess) =>
                  invitationsState.inviteMemberMutation.mutate(input, {
                    onSuccess,
                    onError: handleMutationError,
                  })
                }
                isPending={invitationsState.inviteMemberMutation.isPending}
              />
            ) : null
          }
        />
      </div>

      {canInvite ? (
        <div className="list-enter" style={enterStyle(2)}>
          <InvitationsList
            invitations={invitationsState.invitations}
            isLoading={invitationsState.isLoadingInvitations}
            isFetching={invitationsState.isFetchingInvitations}
            error={invitationsState.errorInvitations}
            page={invitationsState.page}
            limit={invitationsState.limit}
            hasPreviousPage={invitationsState.hasPreviousPage}
            hasNextPage={invitationsState.hasNextPage}
            onPageChange={invitationsState.handlePageChange}
            onRetry={() => void invitationsState.refetchInvitations()}
            canCancel={canInvite}
            onCancel={(invitationId, onSuccess) =>
              invitationsState.cancelInvitationMutation.mutate(
                { invitationId },
                { onSuccess, onError: handleMutationError }
              )
            }
            isCancelling={invitationsState.cancelInvitationMutation.isPending}
          />
        </div>
      ) : null}
    </div>
  )
}
