"use client"

import { useState, type CSSProperties } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { useInvitations, useMembers } from "@/hooks/use-members"
import { useOrganizationPermissions } from "@/hooks/use-organization-settings"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

import { ListErrorState } from "../shared/list-error-state"
import { InvitationsList } from "./invitations-list"
import { InviteMemberForm } from "./invite-member-form"
import { MembersList } from "./members-list"
import { MembersTabs, type MembersTab } from "./members-tabs"
import { getRoleLabel } from "./utils"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

export function MembersSettings() {
  const router = useRouter()
  const [tab, setTab] = useState<MembersTab>("members")
  const {
    data: permissions,
    isLoading: isLoadingPermissions,
    error: permissionsError,
    refetch: refetchPermissions,
  } = useOrganizationPermissions()
  const canInvite = permissions?.canInvite ?? false

  const membersState = useMembers()
  const invitationsState = useInvitations({ enabled: canInvite })

  function handleMutationError(error: Error) {
    toast.error(error.message)
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <header className="flex list-enter flex-col" style={enterStyle(1)}>
        <h1 className="text-2xl font-semibold">Membros</h1>
        <p className="text-sm text-muted-foreground">
          Quem tem acesso a esta organização.
        </p>
      </header>

      {permissionsError ? (
        <div className="list-enter" style={enterStyle(2)}>
          <Card size="sm">
            <CardContent>
              <ListErrorState
                title="Ocorreu um erro ao carregar as permissões"
                onRetry={() => void refetchPermissions()}
              />
            </CardContent>
          </Card>
        </div>
      ) : (
        <>
          {isLoadingPermissions ? (
            <div className="list-enter" style={enterStyle(2)}>
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : canInvite ? (
            <div className="list-enter" style={enterStyle(2)}>
              <InviteMemberForm
                onInvite={(input, onSuccess) =>
                  invitationsState.inviteMemberMutation.mutate(input, {
                    onSuccess: () => {
                      onSuccess()
                      setTab("invitations")
                    },
                    onError: handleMutationError,
                  })
                }
                isPending={invitationsState.inviteMemberMutation.isPending}
              />
            </div>
          ) : null}

          <div
            className="flex list-enter flex-col gap-4"
            style={enterStyle(isLoadingPermissions || canInvite ? 3 : 2)}
          >
            {isLoadingPermissions ? (
              <Skeleton className="h-9 w-72" />
            ) : canInvite ? (
              <MembersTabs
                value={tab}
                onValueChange={setTab}
                invitationCount={invitationsState.invitations?.total}
              />
            ) : null}

            {tab === "members" || !canInvite ? (
              <div
                role={canInvite ? "tabpanel" : undefined}
                id={canInvite ? "members-panel-members" : undefined}
                aria-labelledby={canInvite ? "members-tab-members" : undefined}
              >
                <MembersList
                  members={membersState.members}
                  permissions={permissions}
                  isLoading={membersState.isLoadingMembers}
                  isFetching={membersState.isFetchingMembers}
                  isFetchingNextPage={membersState.isFetchingNextMembersPage}
                  error={membersState.errorMembers}
                  hasNextPage={membersState.hasNextMembersPage}
                  onLoadMore={() => {
                    void membersState.fetchNextMembersPage().then((result) => {
                      if (result.error) {
                        toast.error(result.error.message)
                      }
                    })
                  }}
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
                  isUpdatingRole={
                    membersState.updateMemberRoleMutation.isPending
                  }
                  isRemoving={membersState.removeMemberMutation.isPending}
                  isLeaving={membersState.leaveOrganizationMutation.isPending}
                />
              </div>
            ) : (
              <div
                role="tabpanel"
                id="members-panel-invitations"
                aria-labelledby="members-tab-invitations"
              >
                <InvitationsList
                  invitations={invitationsState.invitations}
                  isLoading={invitationsState.isLoadingInvitations}
                  isFetching={invitationsState.isFetchingInvitations}
                  isFetchingNextPage={
                    invitationsState.isFetchingNextInvitationsPage
                  }
                  error={invitationsState.errorInvitations}
                  hasNextPage={invitationsState.hasNextInvitationsPage}
                  onLoadMore={() => {
                    void invitationsState
                      .fetchNextInvitationsPage()
                      .then((result) => {
                        if (result.error) {
                          toast.error(result.error.message)
                        }
                      })
                  }}
                  onRetry={() => void invitationsState.refetchInvitations()}
                  canCancel={canInvite}
                  onCancel={(invitationId, onSuccess) =>
                    invitationsState.cancelInvitationMutation.mutate(
                      { invitationId },
                      { onSuccess, onError: handleMutationError }
                    )
                  }
                  isCancelling={
                    invitationsState.cancelInvitationMutation.isPending
                  }
                />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
