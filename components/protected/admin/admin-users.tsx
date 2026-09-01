"use client"

import type { CSSProperties } from "react"
import { useRef } from "react"
import { SearchIcon } from "lucide-react"
import { toast } from "sonner"

import { useAdminUsers } from "@/hooks/use-admin-users"
import { useHotkey } from "@/hooks/use-hotkey"
import { cn } from "@/lib/utils"
import { CustomersPagination } from "@/components/protected/customers/customers-pagination"
import { SettingsPageHeader } from "@/components/protected/settings/settings-page-header"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ShortcutKbd } from "@/components/ui/shortcut-kbd"

import { AdminNoResultState } from "./no-result-state"
import { AdminUsersEmptyState } from "./users-empty-state"
import { AdminUsersLoadingState } from "./users-loading-state"
import { AdminUsersTable } from "./users-table"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

export function AdminUsers() {
  const searchInputRef = useRef<HTMLInputElement>(null)

  const {
    users,
    isLoadingUsers,
    isFetchingUsers,
    errorUsers,
    refetchUsers,
    banUserMutation,
    unbanUserMutation,
    revokeSessionsMutation,
    impersonateUserMutation,
    deleteUserMutation,
    handlePageChange,
    handleSearchChange,
    page,
    limit,
    search,
    searchInput,
    hasUsers,
    hasNextPage,
    hasPreviousPage,
  } = useAdminUsers()

  useHotkey({
    key: "/",
    handler: () => {
      const input = searchInputRef.current

      if (!input) {
        return
      }

      input.focus()
      input.select()
    },
  })

  function handleMutationError(error: Error) {
    toast.error(error.message)
  }

  const content = (() => {
    if (isLoadingUsers) {
      return <AdminUsersLoadingState />
    }

    if (errorUsers) {
      return (
        <ListErrorState
          title="Não foi possível carregar os usuários"
          onRetry={() => void refetchUsers()}
        />
      )
    }

    if (!hasUsers && search) {
      return (
        <AdminNoResultState
          search={search}
          entityLabel="usuário"
          onClearSearch={() => handleSearchChange("")}
        />
      )
    }

    if (!hasUsers) {
      return <AdminUsersEmptyState />
    }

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
          : impersonateUserMutation.isPending
            ? {
                action: "impersonate" as const,
                userId: impersonateUserMutation.variables?.userId ?? null,
              }
            : deleteUserMutation.isPending
              ? {
                  action: "delete" as const,
                  userId: deleteUserMutation.variables?.userId ?? null,
                }
              : { action: null, userId: null }

    return (
      <div
        className={cn(
          "overflow-hidden rounded-lg border",
          isFetchingUsers && "animate-pulse"
        )}
      >
        <AdminUsersTable
          users={users?.data ?? []}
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
          onImpersonate={(userId, onSuccess) =>
            impersonateUserMutation.mutate(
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
        />

        <CustomersPagination
          page={page}
          limit={limit}
          total={users?.total || 0}
          onPageChange={handlePageChange}
          hasPreviousPage={hasPreviousPage}
          hasNextPage={hasNextPage}
          itemLabel="usuários"
        />
      </div>
    )
  })()

  return (
    <div className="flex w-full flex-col gap-4">
      <SettingsPageHeader
        title="Usuários"
        description="Todas as contas da plataforma."
      />

      <div
        className="flex list-enter items-center justify-between gap-2"
        style={enterStyle(2)}
      >
        <InputGroup className="w-full max-w-sm">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            ref={searchInputRef}
            placeholder="Buscar usuários"
            value={searchInput}
            onChange={(event) => handleSearchChange(event.target.value)}
            aria-label="Buscar usuários"
            aria-keyshortcuts="/"
          />
          <InputGroupAddon align="inline-end" className="hidden md:flex">
            <ShortcutKbd keys={["/"]} grouped={false} />
          </InputGroupAddon>
        </InputGroup>
      </div>

      <div className="list-enter" style={enterStyle(3)}>
        {content}
      </div>
    </div>
  )
}
