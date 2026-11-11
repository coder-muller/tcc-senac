"use client"

import type { CSSProperties } from "react"
import { useCallback, useEffect, useMemo, useState } from "react"
import type { RowSelectionState } from "@tanstack/react-table"
import { toast } from "sonner"

import {
  useAdminUsers,
  type AdminUsersBulkAction,
} from "@/hooks/use-admin-users"
import type { AdminUserListItem } from "@/server/admin/admin-schema"
import { DeleteItemsDialog } from "@/components/protected/list/delete-items-dialog"
import { ListCard } from "@/components/protected/list/list-card"
import { ListLoadMore } from "@/components/protected/list/list-load-more"
import { ListToolbar } from "@/components/protected/list/list-toolbar"
import { useRowMotion } from "@/components/protected/list/use-row-motion"
import { SettingsPageHeader } from "@/components/protected/settings/settings-page-header"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

import { AdminUsersTable } from "./users-table"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowDown01Icon,
  Logout01Icon,
  SearchIcon,
  UserGroupIcon,
  UnavailableIcon,
  Undo02Icon,
} from "@hugeicons/core-free-icons"

// Every action is one server call per user, so the batch stays small.
const BULK_USERS_MAX = 20

const bulkCopy: Record<
  AdminUsersBulkAction,
  {
    label: (count: number) => string
    description: string
    pendingLabel: string
    confirmVariant?: "default" | "destructive"
    success: (users: AdminUserListItem[]) => string
    error: string
  }
> = {
  ban: {
    label: (count) =>
      count === 1 ? "Banir usuário" : `Banir ${count} usuários`,
    description:
      "Os usuários não poderão entrar na plataforma até serem desbanidos. As sessões ativas serão encerradas.",
    pendingLabel: "Banindo...",
    success: (users) =>
      users.length === 1
        ? `${users[0].name} foi banido`
        : `${users.length} usuários foram banidos`,
    error: "Não foi possível banir os usuários",
  },
  unban: {
    label: (count) =>
      count === 1 ? "Desbanir usuário" : `Desbanir ${count} usuários`,
    description: "Os usuários poderão entrar na plataforma novamente.",
    pendingLabel: "Desbanindo...",
    confirmVariant: "default",
    success: (users) =>
      users.length === 1
        ? `${users[0].name} foi desbanido`
        : `${users.length} usuários foram desbanidos`,
    error: "Não foi possível desbanir os usuários",
  },
  revoke: {
    label: (count) =>
      count === 1
        ? "Encerrar sessões do usuário"
        : `Encerrar sessões de ${count} usuários`,
    description:
      "Todas as sessões ativas destes usuários serão encerradas. Eles precisarão entrar de novo.",
    pendingLabel: "Encerrando...",
    success: (users) =>
      users.length === 1
        ? `Sessões de ${users[0].name} foram encerradas`
        : `Sessões de ${users.length} usuários foram encerradas`,
    error: "Não foi possível encerrar as sessões",
  },
  delete: {
    label: (count) =>
      count === 1 ? "Excluir usuário" : `Excluir ${count} usuários`,
    description:
      "Os usuários serão removidos da plataforma. Empresas das quais são proprietários também serão excluídas. Esta ação não pode ser desfeita.",
    pendingLabel: "Excluindo...",
    success: (users) =>
      users.length === 1
        ? `${users[0].name} foi excluído`
        : `${users.length} usuários foram excluídos`,
    error: "Não foi possível excluir os usuários",
  },
}

const getUserId = (user: AdminUserListItem) => user.id

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function AdminUsers() {
  const {
    users,
    viewerId,
    query,
    isLoadingUsers,
    isFetchingUsers,
    errorUsers,
    refetchUsers,
    banUserMutation,
    unbanUserMutation,
    verifyUserMutation,
    unverifyUserMutation,
    renewTrialMutation,
    revokeSessionsMutation,
    deleteUserMutation,
    bulkUsersMutation,
    handleSearchChange,
    handleUnverifiedOnlyChange,
    search,
    searchInput,
    unverifiedOnly,
  } = useAdminUsers()

  // The target outlives its dialog so the content holds while it fades out.
  const [bulkTarget, setBulkTarget] = useState<{
    action: AdminUsersBulkAction
    users: AdminUserListItem[]
  } | null>(null)
  const [isBulkOpen, setIsBulkOpen] = useState(false)
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})

  // Selection survives scrolling but not a new search: it changes which rows
  // the selection was about.
  const [previousSearch, setPreviousSearch] = useState(search)

  const [previousUnverifiedOnly, setPreviousUnverifiedOnly] =
    useState(unverifiedOnly)

  if (search !== previousSearch || unverifiedOnly !== previousUnverifiedOnly) {
    setPreviousSearch(search)
    setPreviousUnverifiedOnly(unverifiedOnly)
    setRowSelection({})
  }

  const rowMotion = useRowMotion(
    users,
    getUserId,
    `${search}|${unverifiedOnly}`
  )

  // Selected rows may live on pages no longer on screen; remember every
  // user seen so the dialog can still name them.
  const [usersById, setUsersById] = useState<
    ReadonlyMap<string, AdminUserListItem>
  >(() => new Map())

  const unseenUsers =
    users?.filter((user) => usersById.get(user.id) !== user) ?? []

  if (unseenUsers.length > 0) {
    const next = new Map(usersById)

    for (const user of unseenUsers) {
      next.set(user.id, user)
    }

    setUsersById(next)
  }

  const selectedUsers = useMemo(
    () =>
      Object.keys(rowSelection)
        .filter((id) => rowSelection[id])
        .map((id) => usersById.get(id))
        .filter((user) => user !== undefined),
    [rowSelection, usersById]
  )

  // Banir and Desbanir act only on the half of the selection they apply to.
  const activeSelected = selectedUsers.filter((user) => !user.banned)
  const bannedSelected = selectedUsers.filter((user) => user.banned)

  // A row that acted on its own leaves the selection: a user just deleted
  // would still be counted, and the next batch would stop on an id the
  // server no longer finds. Dropping the record too keeps a stale banned
  // flag from deciding what Banir and Desbanir act on; the page puts it
  // back with fresh data.
  const dropFromSelection = useCallback((userId: string) => {
    setRowSelection((current) => {
      if (!current[userId]) return current

      const next = { ...current }
      delete next[userId]

      return next
    })

    setUsersById((current) => {
      if (!current.has(userId)) return current

      const next = new Map(current)
      next.delete(userId)

      return next
    })
  }, [])

  const handleRequestBulk = useCallback(
    (action: AdminUsersBulkAction, targets: AdminUserListItem[]) => {
      if (targets.length > 0) {
        setBulkTarget({ action, users: targets })
        setIsBulkOpen(true)
      }
    },
    []
  )

  function handleConfirmBulk() {
    if (!bulkTarget || bulkTarget.users.length === 0) {
      return
    }

    const { action, users: targets } = bulkTarget
    const copy = bulkCopy[action]
    const ids = targets.map((user) => user.id)

    bulkUsersMutation.mutate(
      { action, userIds: ids },
      {
        onSuccess: () => {
          setIsBulkOpen(false)
          setRowSelection({})
          if (action === "delete") rowMotion.exit(ids)
          toast.success(copy.success(targets))
        },
        onError: (error) => {
          // Part of the batch may already be done; the list refetches, so a
          // fresh selection beats retrying users the server just refused.
          setIsBulkOpen(false)
          setRowSelection({})
          toast.error(getErrorMessage(error, copy.error))
        },
      }
    )
  }

  function handleMutationError(error: Error) {
    toast.error(error.message)
  }

  useEffect(() => {
    if (!errorUsers || !users) return

    toast.error("Não foi possível atualizar a lista", {
      id: "admin-users-refetch-error",
      description: getErrorMessage(errorUsers, ""),
      action: {
        label: "Tentar de novo",
        onClick: () => void refetchUsers(),
      },
    })
  }, [users, errorUsers, refetchUsers])

  const pending = banUserMutation.isPending
    ? {
        action: "ban" as const,
        userId: banUserMutation.variables?.userId ?? null,
      }
    : unbanUserMutation.isPending
      ? {
          action: "unban" as const,
          userId: unbanUserMutation.variables?.userId ?? null,
        }
      : verifyUserMutation.isPending
        ? {
            action: "verify" as const,
            userId: verifyUserMutation.variables?.userId ?? null,
          }
        : unverifyUserMutation.isPending
          ? {
              action: "unverify" as const,
              userId: unverifyUserMutation.variables?.userId ?? null,
            }
          : renewTrialMutation.isPending
            ? {
                action: "renew-trial" as const,
                userId: renewTrialMutation.variables?.userId ?? null,
              }
            : revokeSessionsMutation.isPending
              ? {
                  action: "revoke" as const,
                  userId: revokeSessionsMutation.variables?.userId ?? null,
                }
              : deleteUserMutation.isPending
                ? {
                    action: "delete" as const,
                    userId: deleteUserMutation.variables?.userId ?? null,
                  }
                : { action: null, userId: null }

  const isSearching = search !== ""
  const isFiltering = isSearching || unverifiedOnly

  const emptyState = (
    <Empty className="border-0 py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          {isFiltering ? (
            <HugeiconsIcon icon={SearchIcon} strokeWidth={2} />
          ) : (
            <HugeiconsIcon icon={UserGroupIcon} strokeWidth={2} />
          )}
        </EmptyMedia>
        <EmptyTitle className="text-base">
          {isFiltering ? "Nenhum usuário encontrado" : "Nenhum usuário"}
        </EmptyTitle>
        <EmptyDescription>
          {isSearching
            ? "Nenhum usuário corresponde à busca."
            : unverifiedOnly
              ? "Todas as contas estão verificadas."
              : "Os usuários da plataforma aparecem aqui."}
        </EmptyDescription>
      </EmptyHeader>
      {isFiltering ? (
        <EmptyContent>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              isSearching
                ? handleSearchChange("")
                : handleUnverifiedOnlyChange(false)
            }
          >
            {isSearching ? "Limpar busca" : "Mostrar todos"}
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  )

  const bulkAction = bulkTarget?.action ?? "delete"
  const bulkTargetUsers = bulkTarget?.users ?? []

  return (
    <>
      <div className="flex w-full flex-col gap-4">
        <SettingsPageHeader
          title="Usuários"
          description="Todas as contas da plataforma."
        />

        <p role="status" className="sr-only">
          {isFetchingUsers && users ? "Atualizando usuários…" : ""}
        </p>

        <div className="list-enter" style={enterStyle(2)}>
          <ListToolbar
            search={searchInput}
            onSearchChange={handleSearchChange}
            placeholder="Buscar usuários"
            searchLabel="Buscar usuários por nome ou e-mail"
            selectedCount={selectedUsers.length}
            selectionLabel="Ações para os usuários selecionados"
            onDeleteSelected={() => handleRequestBulk("delete", selectedUsers)}
            onClearSelection={() => setRowSelection({})}
            hotkeysEnabled={!isBulkOpen}
            selectionActions={
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button variant="outline" size="sm">
                      Ações
                      <HugeiconsIcon
                        icon={ArrowDown01Icon}
                        strokeWidth={2}
                        data-icon="inline-end"
                      />
                    </Button>
                  }
                />
                <DropdownMenuContent align="end">
                  <DropdownMenuGroup>
                    {activeSelected.length > 0 ? (
                      <DropdownMenuItem
                        onClick={() => handleRequestBulk("ban", activeSelected)}
                      >
                        <HugeiconsIcon icon={UnavailableIcon} strokeWidth={2} />
                        Banir
                        {activeSelected.length !== selectedUsers.length ? (
                          <span className="tabular-nums">
                            ({activeSelected.length})
                          </span>
                        ) : null}
                      </DropdownMenuItem>
                    ) : null}
                    {bannedSelected.length > 0 ? (
                      <DropdownMenuItem
                        onClick={() =>
                          handleRequestBulk("unban", bannedSelected)
                        }
                      >
                        <HugeiconsIcon icon={Undo02Icon} strokeWidth={2} />
                        Desbanir
                        {bannedSelected.length !== selectedUsers.length ? (
                          <span className="tabular-nums">
                            ({bannedSelected.length})
                          </span>
                        ) : null}
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuItem
                      onClick={() => handleRequestBulk("revoke", selectedUsers)}
                    >
                      <HugeiconsIcon icon={Logout01Icon} strokeWidth={2} />
                      Encerrar sessões
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            }
          >
            <Button
              variant={unverifiedOnly ? "secondary" : "outline"}
              size="sm"
              aria-pressed={unverifiedOnly}
              onClick={() => handleUnverifiedOnlyChange(!unverifiedOnly)}
            >
              Não verificados
            </Button>
          </ListToolbar>
        </div>

        <div className="list-enter" style={enterStyle(3)}>
          {errorUsers && !users ? (
            <ListErrorState
              title="Não foi possível carregar os usuários"
              onRetry={() => void refetchUsers()}
            />
          ) : (
            <ListCard>
              <AdminUsersTable
                users={rowMotion.rows}
                rowMotion={rowMotion}
                footer={<ListLoadMore query={query} />}
                isLoading={isLoadingUsers}
                isFetching={isFetchingUsers}
                viewerId={viewerId}
                pendingAction={pending.action}
                pendingUserId={pending.userId}
                onBan={(userId, onSuccess) =>
                  banUserMutation.mutate(
                    { userId },
                    {
                      onSuccess: () => {
                        onSuccess()
                        dropFromSelection(userId)
                      },
                      onError: handleMutationError,
                    }
                  )
                }
                onUnban={(userId, onSuccess) =>
                  unbanUserMutation.mutate(
                    { userId },
                    {
                      onSuccess: () => {
                        onSuccess()
                        dropFromSelection(userId)
                      },
                      onError: handleMutationError,
                    }
                  )
                }
                onVerify={(userId, onSuccess) =>
                  verifyUserMutation.mutate(
                    { userId },
                    {
                      onSuccess: () => {
                        onSuccess()
                        // It no longer matches "Não verificados".
                        if (unverifiedOnly) {
                          dropFromSelection(userId)
                          rowMotion.exit([userId])
                        }
                      },
                      onError: handleMutationError,
                    }
                  )
                }
                onUnverify={(userId, onSuccess) =>
                  unverifyUserMutation.mutate(
                    { userId },
                    { onSuccess, onError: handleMutationError }
                  )
                }
                onRenewTrial={(userId, onSuccess) =>
                  renewTrialMutation.mutate(
                    { userId },
                    { onSuccess, onError: handleMutationError }
                  )
                }
                onRevokeSessions={(userId, onSuccess) =>
                  revokeSessionsMutation.mutate(
                    { userId },
                    {
                      onSuccess: () => {
                        onSuccess()
                        dropFromSelection(userId)
                      },
                      onError: handleMutationError,
                    }
                  )
                }
                onDelete={(userId, onSuccess) =>
                  deleteUserMutation.mutate(
                    { userId },
                    {
                      onSuccess: () => {
                        onSuccess()
                        dropFromSelection(userId)
                        rowMotion.exit([userId])
                      },
                      onError: handleMutationError,
                    }
                  )
                }
                rowSelection={rowSelection}
                onRowSelectionChange={setRowSelection}
                emptyState={emptyState}
              />
            </ListCard>
          )}
        </div>
      </div>

      <DeleteItemsDialog
        items={bulkTargetUsers.map((user) => ({
          id: user.id,
          title: user.name,
          subtitle: user.email,
        }))}
        noun={["usuário", "usuários"]}
        label={bulkCopy[bulkAction].label}
        description={bulkCopy[bulkAction].description}
        confirmVariant={bulkCopy[bulkAction].confirmVariant}
        pendingLabel={bulkCopy[bulkAction].pendingLabel}
        maxItems={BULK_USERS_MAX}
        open={isBulkOpen}
        onOpenChange={setIsBulkOpen}
        onConfirm={handleConfirmBulk}
        isPending={bulkUsersMutation.isPending}
      />
    </>
  )
}
