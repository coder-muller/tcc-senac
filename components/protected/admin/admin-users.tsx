"use client"

import type { CSSProperties } from "react"
import { useEffect } from "react"
import { SearchIcon, UsersIcon } from "lucide-react"
import { toast } from "sonner"

import { useAdminUsers } from "@/hooks/use-admin-users"
import { ListCard } from "@/components/protected/list/list-card"
import { ListPagination } from "@/components/protected/list/list-pagination"
import { ListToolbar } from "@/components/protected/list/list-toolbar"
import { SettingsPageHeader } from "@/components/protected/settings/settings-page-header"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

import { AdminUsersTable } from "./users-table"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function AdminUsers() {
  const {
    users,
    isLoadingUsers,
    isFetchingUsers,
    errorUsers,
    refetchUsers,
    banUserMutation,
    unbanUserMutation,
    revokeSessionsMutation,
    deleteUserMutation,
    handlePageChange,
    handleSearchChange,
    page,
    limit,
    search,
    searchInput,
    hasNextPage,
    hasPreviousPage,
  } = useAdminUsers()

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

  const emptyState = (
    <Empty className="border-0 py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          {isSearching ? <SearchIcon /> : <UsersIcon />}
        </EmptyMedia>
        <EmptyTitle className="text-base">
          {isSearching ? "Nenhum usuário encontrado" : "Nenhum usuário"}
        </EmptyTitle>
        <EmptyDescription>
          {isSearching
            ? "Nenhum usuário corresponde à busca."
            : "Os usuários da plataforma aparecem aqui."}
        </EmptyDescription>
      </EmptyHeader>
      {isSearching ? (
        <EmptyContent>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleSearchChange("")}
          >
            Limpar busca
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  )

  return (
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
          selectedCount={0}
          selectionLabel=""
          onDeleteSelected={() => {}}
          onClearSelection={() => {}}
          hotkeysEnabled={true}
        />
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
              users={users?.data}
              isLoading={isLoadingUsers}
              isFetching={isFetchingUsers}
              viewerId={users?.viewerId ?? ""}
              pendingAction={pending.action}
              pendingUserId={pending.userId}
              onBan={(userId, onSuccess) =>
                banUserMutation.mutate(
                  { userId },
                  { onSuccess, onError: handleMutationError }
                )
              }
              onUnban={(userId, onSuccess) =>
                unbanUserMutation.mutate(
                  { userId },
                  { onSuccess, onError: handleMutationError }
                )
              }
              onRevokeSessions={(userId, onSuccess) =>
                revokeSessionsMutation.mutate(
                  { userId },
                  { onSuccess, onError: handleMutationError }
                )
              }
              onDelete={(userId, onSuccess) =>
                deleteUserMutation.mutate(
                  { userId },
                  { onSuccess, onError: handleMutationError }
                )
              }
              emptyState={emptyState}
            />

            {users ? (
              <ListPagination
                page={page}
                limit={limit}
                total={users.total}
                onPageChange={handlePageChange}
                hasPreviousPage={hasPreviousPage}
                hasNextPage={hasNextPage}
                itemLabel="usuários"
              />
            ) : null}
          </ListCard>
        )}
      </div>
    </div>
  )
}
