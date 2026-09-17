"use client"

import type { CSSProperties } from "react"
import { useEffect } from "react"
import { Building2Icon, SearchIcon } from "lucide-react"
import { toast } from "sonner"

import { useAdminOrganizations } from "@/hooks/use-admin-organizations"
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

import { AdminOrganizationsTable } from "./organizations-table"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function AdminOrganizations() {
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
    hasNextPage,
    hasPreviousPage,
  } = useAdminOrganizations()

  function handleMutationError(error: Error) {
    toast.error(error.message)
  }

  useEffect(() => {
    if (!errorOrganizations || !organizations) return

    toast.error("Não foi possível atualizar a lista", {
      id: "admin-organizations-refetch-error",
      description: getErrorMessage(errorOrganizations, ""),
      action: {
        label: "Tentar de novo",
        onClick: () => void refetchOrganizations(),
      },
    })
  }, [organizations, errorOrganizations, refetchOrganizations])

  const isFiltering = search !== ""

  const emptyState = (
    <Empty className="border-0 py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          {isFiltering ? <SearchIcon /> : <Building2Icon />}
        </EmptyMedia>
        <EmptyTitle className="text-base">
          {isFiltering
            ? "Nenhuma organização encontrada"
            : "Nenhuma organização"}
        </EmptyTitle>
        <EmptyDescription>
          {isFiltering
            ? "Nenhuma organização corresponde à busca."
            : "As organizações da plataforma aparecem aqui."}
        </EmptyDescription>
      </EmptyHeader>
      {isFiltering ? (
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
        title="Organizações"
        description="Todas as organizações da plataforma."
      />

      <p role="status" className="sr-only">
        {isFetchingOrganizations && organizations
          ? "Atualizando organizações…"
          : ""}
      </p>

      <div className="flex flex-col gap-4">
        <div className="list-enter" style={enterStyle(2)}>
          <ListToolbar
            search={searchInput}
            onSearchChange={handleSearchChange}
            placeholder="Buscar organizações"
            searchLabel="Buscar organizações por nome ou slug"
            selectedCount={0}
            selectionLabel=""
            onDeleteSelected={() => {}}
            onClearSelection={() => {}}
            hotkeysEnabled={true}
          />
        </div>

        <div className="list-enter" style={enterStyle(3)}>
          {errorOrganizations && !organizations ? (
            <ListErrorState
              title="Não foi possível carregar as organizações"
              onRetry={() => void refetchOrganizations()}
            />
          ) : (
            <ListCard>
              <AdminOrganizationsTable
                organizations={organizations?.data}
                isLoading={isLoadingOrganizations}
                isFetching={isFetchingOrganizations}
                deletingOrganizationId={
                  deleteOrganizationMutation.isPending
                    ? (deleteOrganizationMutation.variables?.organizationId ??
                      null)
                    : null
                }
                onDelete={(organizationId, onSuccess) =>
                  deleteOrganizationMutation.mutate(
                    { organizationId },
                    { onSuccess, onError: handleMutationError }
                  )
                }
                emptyState={emptyState}
              />

              {organizations ? (
                <ListPagination
                  page={page}
                  limit={limit}
                  total={organizations.total}
                  onPageChange={handlePageChange}
                  hasPreviousPage={hasPreviousPage}
                  hasNextPage={hasNextPage}
                  itemLabel="organizações"
                />
              ) : null}
            </ListCard>
          )}
        </div>
      </div>
    </div>
  )
}
