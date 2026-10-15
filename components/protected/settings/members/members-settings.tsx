"use client"

import type { CSSProperties } from "react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import type { RowSelectionState } from "@tanstack/react-table"
import { toast } from "sonner"

import { useInvitations, useMembers } from "@/hooks/use-members"
import { useOrganizationPermissions } from "@/hooks/use-organization-settings"
import {
  memberRoleFilters,
  type OrganizationMember,
  type UpdateMemberRoleInput,
} from "@/server/organizations/organization-schema"
import { ListCard } from "@/components/protected/list/list-card"
import { ListPagination } from "@/components/protected/list/list-pagination"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { SettingsPageHeader } from "../settings-page-header"
import { OrganizationPill } from "@/components/protected/settings/shared/organization-pill"
import { ListErrorState } from "../shared/list-error-state"
import { InvitationsList } from "./invitations-list"
import { InviteMemberDialog } from "./invite-member-dialog"
import { MembersTable } from "./members-table"
import { MembersToolbar } from "./members-toolbar"
import { RemoveMembersDialog } from "./remove-members-dialog"
import { getRoleLabel } from "./utils"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Mail01Icon,
  UserGroupIcon,
  FilterRemoveIcon,
} from "@hugeicons/core-free-icons"

const NO_BUSY_MEMBERS: ReadonlySet<string> = new Set()

// Underline tabs sit on the list's own border, Vercel style: without
// `after:bottom-0` the mark floats 5px below it, detached.
const tabTriggerClassName =
  "h-10 flex-none rounded-none px-1 pb-2.5 has-data-[icon=inline-start]:pl-1 group-data-horizontal/tabs:after:bottom-0"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function MembersSettings() {
  const router = useRouter()
  const {
    data: permissions,
    isLoading: isLoadingPermissions,
    error: permissionsError,
    refetch: refetchPermissions,
  } = useOrganizationPermissions()

  const canInvite = permissions?.canInvite ?? false
  const canUpdateRole = permissions?.canUpdateRole ?? false
  const canRemove = permissions?.canRemoveMember ?? false
  const currentMemberId = permissions?.currentMemberId ?? ""
  const currentRole = permissions?.currentRole ?? ""

  const {
    members,
    isLoadingMembers,
    isFetchingMembers,
    isPlaceholderMembers,
    errorMembers,
    refetchMembers,
    page,
    limit,
    hasNextPage,
    hasPreviousPage,
    handlePageChange,
    search,
    searchInput,
    roles,
    sort,
    handleSearchChange,
    handleRolesChange,
    handleSortChange,
    clearListFilters,
    updateMemberRoleMutation,
    removeMembersMutation,
    leaveOrganizationMutation,
  } = useMembers()

  const invitationsState = useInvitations({ enabled: canInvite })

  const [deleteTarget, setDeleteTarget] = useState<OrganizationMember[]>([])
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})

  const filtersKey = JSON.stringify([search, roles, sort])
  const [previousFiltersKey, setPreviousFiltersKey] = useState(filtersKey)

  if (filtersKey !== previousFiltersKey) {
    setPreviousFiltersKey(filtersKey)
    setRowSelection({})
  }

  const [membersById, setMembersById] = useState<
    ReadonlyMap<string, OrganizationMember>
  >(() => new Map())

  const unseenMembers =
    members?.data.filter((member) => membersById.get(member.id) !== member) ??
    []

  if (unseenMembers.length > 0) {
    const next = new Map(membersById)

    for (const member of unseenMembers) {
      next.set(member.id, member)
    }

    setMembersById(next)
  }

  const selectedMembers = useMemo(
    () =>
      Object.keys(rowSelection)
        .filter((id) => rowSelection[id])
        .map((id) => membersById.get(id))
        .filter((member) => member !== undefined),
    [membersById, rowSelection]
  )

  const busyMemberIds = useMemo<ReadonlySet<string>>(() => {
    const ids = new Set<string>()

    if (
      updateMemberRoleMutation.isPending &&
      updateMemberRoleMutation.variables
    ) {
      ids.add(updateMemberRoleMutation.variables.memberId)
    }

    if (removeMembersMutation.isPending && removeMembersMutation.variables) {
      for (const id of removeMembersMutation.variables) {
        ids.add(id)
      }
    }

    return ids.size > 0 ? ids : NO_BUSY_MEMBERS
  }, [
    removeMembersMutation.isPending,
    removeMembersMutation.variables,
    updateMemberRoleMutation.isPending,
    updateMemberRoleMutation.variables,
  ])

  const handleRequestDelete = useCallback((targets: OrganizationMember[]) => {
    if (targets.length > 0) {
      setDeleteTarget(targets)
      setIsDeleteOpen(true)
    }
  }, [])

  const handleChangeRole = useCallback(
    (member: OrganizationMember, role: UpdateMemberRoleInput["role"]) => {
      updateMemberRoleMutation.mutate(
        { memberId: member.id, role },
        {
          onSuccess: () => {
            toast.success(
              `${member.user.name} agora é ${getRoleLabel(role).toLowerCase()}`
            )
          },
          onError: (error) => {
            toast.error(
              getErrorMessage(error, "Não foi possível atualizar o papel")
            )
          },
        }
      )
    },
    [updateMemberRoleMutation]
  )

  const handleLeave = useCallback(() => {
    leaveOrganizationMutation.mutate(undefined, {
      onSuccess: () => {
        toast.success("Você saiu da empresa")
        router.push("/dashboard")
        router.refresh()
      },
      onError: (error) => {
        toast.error(getErrorMessage(error, "Não foi possível sair da empresa"))
      },
    })
  }, [leaveOrganizationMutation, router])

  useEffect(() => {
    if (!errorMembers || !members) return

    toast.error("Não foi possível atualizar a lista", {
      id: "members-refetch-error",
      description: getErrorMessage(errorMembers, ""),
      action: {
        label: "Tentar de novo",
        onClick: () => void refetchMembers(),
      },
    })
  }, [errorMembers, members, refetchMembers])

  function handleConfirmDelete() {
    const count = deleteTarget.length

    if (count === 0) {
      return
    }

    removeMembersMutation.mutate(
      deleteTarget.map((member) => member.id),
      {
        onSuccess: () => {
          setIsDeleteOpen(false)
          setRowSelection({})
          toast.success(
            count === 1
              ? `${deleteTarget[0].user.name} foi removido da empresa`
              : `${count} membros foram removidos`
          )
        },
        onError: (error) => {
          // Some of the batch may already be gone; the list refetches, so a
          // fresh selection beats retrying ids that no longer exist.
          setIsDeleteOpen(false)
          setRowSelection({})
          toast.error(
            getErrorMessage(error, "Não foi possível remover os membros")
          )
        },
      }
    )
  }

  const isFiltering = search !== "" || roles.length !== memberRoleFilters.length
  const isOverlayOpen = isDeleteOpen

  const emptyState = (
    <Empty className="border-0 py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          {isFiltering ? (
            <HugeiconsIcon icon={FilterRemoveIcon} strokeWidth={2} />
          ) : (
            <HugeiconsIcon icon={UserGroupIcon} strokeWidth={2} />
          )}
        </EmptyMedia>
        <EmptyTitle className="text-base">
          {isFiltering ? "Nenhum membro encontrado" : "Nenhum membro"}
        </EmptyTitle>
        <EmptyDescription>
          {isFiltering
            ? "Nenhum membro corresponde à busca ou aos filtros aplicados."
            : "As pessoas com acesso à empresa aparecem aqui."}
        </EmptyDescription>
      </EmptyHeader>
      {isFiltering ? (
        <EmptyContent>
          <Button variant="outline" size="sm" onClick={clearListFilters}>
            Limpar filtros
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  )

  const membersPanel = (
    <>
      <MembersToolbar
        search={searchInput}
        onSearchChange={handleSearchChange}
        roles={roles}
        sort={sort}
        onRolesChange={handleRolesChange}
        onSortChange={handleSortChange}
        selectedCount={selectedMembers.length}
        onDeleteSelected={() => handleRequestDelete(selectedMembers)}
        onClearSelection={() => setRowSelection({})}
        hotkeysEnabled={!isOverlayOpen}
      />

      {errorMembers && !members ? (
        <ListErrorState
          title="Ocorreu um erro ao carregar os membros"
          onRetry={() => void refetchMembers()}
        />
      ) : (
        <ListCard>
          <MembersTable
            members={members?.data}
            isLoading={isLoadingPermissions || isLoadingMembers}
            isFetching={isFetchingMembers}
            currentMemberId={currentMemberId}
            currentRole={currentRole}
            canUpdateRole={canUpdateRole}
            canRemove={canRemove}
            busyMemberIds={busyMemberIds}
            isLeaving={leaveOrganizationMutation.isPending}
            rowSelection={rowSelection}
            onRowSelectionChange={setRowSelection}
            onChangeRole={handleChangeRole}
            onRemove={(member) => handleRequestDelete([member])}
            onLeave={handleLeave}
            emptyState={emptyState}
          />

          {members && members.total > 0 ? (
            <ListPagination
              page={page}
              limit={limit}
              total={members.total}
              onPageChange={handlePageChange}
              hasPreviousPage={hasPreviousPage}
              hasNextPage={hasNextPage}
              isPlaceholder={isPlaceholderMembers}
              itemLabel="membros"
            />
          ) : null}
        </ListCard>
      )}
    </>
  )

  return (
    <>
      <div className="flex w-full flex-col gap-6">
        <SettingsPageHeader
          title="Membros"
          description="Quem tem acesso e o que cada pessoa pode fazer."
          context={<OrganizationPill />}
          actions={
            isLoadingPermissions ? (
              <Skeleton className="h-9 w-44" />
            ) : canInvite ? (
              <InviteMemberDialog
                onInvite={async (input) => {
                  await invitationsState.inviteMemberMutation.mutateAsync(input)
                }}
                isPending={invitationsState.inviteMemberMutation.isPending}
                hotkeysEnabled={!isOverlayOpen}
              />
            ) : undefined
          }
        />

        {permissionsError ? (
          <div className="list-enter" style={enterStyle(2)}>
            <ListErrorState
              title="Ocorreu um erro ao carregar as permissões"
              onRetry={() => void refetchPermissions()}
            />
          </div>
        ) : (
          <>
            <p role="status" className="sr-only">
              {isFetchingMembers && members ? "Atualizando membros…" : ""}
            </p>

            <div className="list-enter" style={enterStyle(2)}>
              {canInvite ? (
                <Tabs defaultValue="members" className="gap-6">
                  <TabsList
                    variant="line"
                    className="h-auto w-full justify-start gap-6 rounded-none border-b p-0"
                  >
                    <TabsTrigger
                      value="members"
                      className={tabTriggerClassName}
                    >
                      <HugeiconsIcon
                        icon={UserGroupIcon}
                        strokeWidth={2}
                        data-icon="inline-start"
                      />
                      Membros
                    </TabsTrigger>
                    <TabsTrigger
                      value="invitations"
                      className={tabTriggerClassName}
                    >
                      <HugeiconsIcon
                        icon={Mail01Icon}
                        strokeWidth={2}
                        data-icon="inline-start"
                      />
                      Convites
                      {invitationsState.invitations != null
                        ? ` (${invitationsState.invitations.total})`
                        : null}
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent
                    value="members"
                    className="space-y-4 outline-none"
                  >
                    {membersPanel}
                  </TabsContent>

                  <TabsContent value="invitations" className="outline-none">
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
                      onCancel={(invitationId) => {
                        const invitation =
                          invitationsState.invitations?.data.find(
                            (item) => item.id === invitationId
                          )

                        invitationsState.cancelInvitationMutation.mutate(
                          { invitationId },
                          {
                            onSuccess: () => {
                              toast.success(
                                invitation
                                  ? `Convite de ${invitation.email} cancelado`
                                  : "Convite cancelado"
                              )
                            },
                            onError: (error) => {
                              toast.error(
                                getErrorMessage(
                                  error,
                                  "Não foi possível cancelar o convite"
                                )
                              )
                            },
                          }
                        )
                      }}
                      cancellingInvitationId={
                        invitationsState.cancelInvitationMutation.isPending
                          ? invitationsState.cancelInvitationMutation.variables
                              ?.invitationId
                          : undefined
                      }
                    />
                  </TabsContent>
                </Tabs>
              ) : (
                <div className="space-y-4">{membersPanel}</div>
              )}
            </div>
          </>
        )}
      </div>

      <RemoveMembersDialog
        members={deleteTarget}
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        onConfirm={handleConfirmDelete}
        isPending={removeMembersMutation.isPending}
      />
    </>
  )
}
