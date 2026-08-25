"use client"

import type { CSSProperties } from "react"
import { useRef } from "react"
import { SearchIcon } from "lucide-react"
import { toast } from "sonner"

import { useAdminOrganizations } from "@/hooks/use-admin-organizations"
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
import { AdminOrganizationsEmptyState } from "./organizations-empty-state"
import { AdminOrganizationsLoadingState } from "./organizations-loading-state"
import { AdminOrganizationsTable } from "./organizations-table"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

export function AdminOrganizations() {
  const searchInputRef = useRef<HTMLInputElement>(null)

  const {
    organizations,
    isLoadingOrganizations,
    isFetchingOrganizations,
    errorOrganizations,
    refetchOrganizations,
    deleteOrganizationMutation,
    handlePageChange,
    handleSearchChange,
    page,
    limit,
    search,
    searchInput,
    hasOrganizations,
    hasNextPage,
    hasPreviousPage,
  } = useAdminOrganizations()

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
    if (isLoadingOrganizations) {
      return <AdminOrganizationsLoadingState />
    }

    if (errorOrganizations) {
      return (
        <ListErrorState
          title="Não foi possível carregar as organizações"
          onRetry={() => void refetchOrganizations()}
        />
      )
    }

    if (!hasOrganizations && search) {
      return (
        <AdminNoResultState
          search={search}
          entityLabel="organização"
          onClearSearch={() => handleSearchChange("")}
        />
      )
    }

    if (!hasOrganizations) {
      return <AdminOrganizationsEmptyState />
    }

    return (
      <div
        className={cn(
          "overflow-hidden rounded-lg border",
          isFetchingOrganizations && "animate-pulse"
        )}
      >
        <AdminOrganizationsTable
          organizations={organizations?.data ?? []}
          deletingOrganizationId={
            deleteOrganizationMutation.isPending
              ? (deleteOrganizationMutation.variables?.organizationId ?? null)
              : null
          }
          onDelete={(organizationId, onSuccess) =>
            deleteOrganizationMutation.mutate(
              { organizationId },
              { onSuccess, onError: handleMutationError }
            )
          }
        />

        <CustomersPagination
          page={page}
          limit={limit}
          total={organizations?.total || 0}
          onPageChange={handlePageChange}
          hasPreviousPage={hasPreviousPage}
          hasNextPage={hasNextPage}
          itemLabel="organizações"
        />
      </div>
    )
  })()

  return (
    <div className="flex w-full flex-col gap-4">
      <SettingsPageHeader
        title="Organizações"
        description="Todas as organizações da plataforma."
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
            placeholder="Buscar organizações"
            value={searchInput}
            onChange={(event) => handleSearchChange(event.target.value)}
            aria-label="Buscar organizações"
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
