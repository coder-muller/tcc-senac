"use client"

import type { CSSProperties } from "react"
import { useCallback, useEffect, useMemo, useState } from "react"
import type { RowSelectionState } from "@tanstack/react-table"
import { toast } from "sonner"

import { useAdminOrganizations } from "@/hooks/use-admin-organizations"
import type { AdminOrganizationListItem } from "@/server/admin/admin-schema"
import { DeleteItemsDialog } from "@/components/protected/list/delete-items-dialog"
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
import { HugeiconsIcon } from "@hugeicons/react"
import { BankIcon, SearchIcon } from "@hugeicons/core-free-icons"

// Each organization leaves through its own server call, so the batch
// stays small.
const DELETE_ORGANIZATIONS_MAX = 20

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
    deleteOrganizationsMutation,
    handlePageChange,
    handleSearchChange,
    page,
    limit,
    search,
    searchInput,
    hasNextPage,
    hasPreviousPage,
  } = useAdminOrganizations()

  // Targets outlive their dialog so the content holds while it fades out.
  const [deleteTarget, setDeleteTarget] = useState<AdminOrganizationListItem[]>(
    []
  )
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})

  // Selection survives paging but not a new search: it changes which rows
  // the selection was about.
  const [previousSearch, setPreviousSearch] = useState(search)

  if (search !== previousSearch) {
    setPreviousSearch(search)
    setRowSelection({})
  }

  // Selected rows may live on pages no longer on screen; remember every
  // organization seen so the dialog can still name them.
  const [organizationsById, setOrganizationsById] = useState<
    ReadonlyMap<string, AdminOrganizationListItem>
  >(() => new Map())

  const unseenOrganizations =
    organizations?.data.filter(
      (organization) => organizationsById.get(organization.id) !== organization
    ) ?? []

  if (unseenOrganizations.length > 0) {
    const next = new Map(organizationsById)

    for (const organization of unseenOrganizations) {
      next.set(organization.id, organization)
    }

    setOrganizationsById(next)
  }

  const selectedOrganizations = useMemo(
    () =>
      Object.keys(rowSelection)
        .filter((id) => rowSelection[id])
        .map((id) => organizationsById.get(id))
        .filter((organization) => organization !== undefined),
    [organizationsById, rowSelection]
  )

  // A row that deleted itself leaves the selection: it would still be
  // counted, and the next batch would stop on an id the server no longer
  // finds.
  const dropFromSelection = useCallback((organizationId: string) => {
    setRowSelection((current) => {
      if (!current[organizationId]) return current

      const next = { ...current }
      delete next[organizationId]

      return next
    })

    setOrganizationsById((current) => {
      if (!current.has(organizationId)) return current

      const next = new Map(current)
      next.delete(organizationId)

      return next
    })
  }, [])

  const handleRequestDelete = useCallback(
    (targets: AdminOrganizationListItem[]) => {
      if (targets.length > 0) {
        setDeleteTarget(targets)
        setIsDeleteOpen(true)
      }
    },
    []
  )

  function handleConfirmDelete() {
    const count = deleteTarget.length

    if (count === 0) {
      return
    }

    deleteOrganizationsMutation.mutate(
      deleteTarget.map((organization) => organization.id),
      {
        onSuccess: () => {
          setIsDeleteOpen(false)
          setRowSelection({})
          toast.success(
            count === 1
              ? `${deleteTarget[0].name} foi excluída`
              : `${count} empresas foram excluídas`
          )
        },
        onError: (error) => {
          // Part of the batch may already be gone; the list refetches, so a
          // fresh selection beats retrying ids that no longer exist.
          setIsDeleteOpen(false)
          setRowSelection({})
          toast.error(
            getErrorMessage(error, "Não foi possível excluir as empresas")
          )
        },
      }
    )
  }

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
          {isFiltering ? (
            <HugeiconsIcon icon={SearchIcon} strokeWidth={2} />
          ) : (
            <HugeiconsIcon icon={BankIcon} strokeWidth={2} />
          )}
        </EmptyMedia>
        <EmptyTitle className="text-base">
          {isFiltering ? "Nenhuma empresa encontrada" : "Nenhuma empresa"}
        </EmptyTitle>
        <EmptyDescription>
          {isFiltering
            ? "Nenhuma empresa corresponde à busca."
            : "As empresas da plataforma aparecem aqui."}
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
    <>
      <div className="flex w-full flex-col gap-4">
        <SettingsPageHeader
          title="Empresas"
          description="Todas as empresas da plataforma."
        />

        <p role="status" className="sr-only">
          {isFetchingOrganizations && organizations
            ? "Atualizando empresas…"
            : ""}
        </p>

        <div className="flex flex-col gap-4">
          <div className="list-enter" style={enterStyle(2)}>
            <ListToolbar
              search={searchInput}
              onSearchChange={handleSearchChange}
              placeholder="Buscar empresas"
              searchLabel="Buscar empresas por nome ou slug"
              selectedCount={selectedOrganizations.length}
              selectionLabel="Ações para as empresas selecionadas"
              onDeleteSelected={() =>
                handleRequestDelete(selectedOrganizations)
              }
              onClearSelection={() => setRowSelection({})}
              hotkeysEnabled={!isDeleteOpen}
            />
          </div>

          <div className="list-enter" style={enterStyle(3)}>
            {errorOrganizations && !organizations ? (
              <ListErrorState
                title="Não foi possível carregar as empresas"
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
                      {
                        onSuccess: () => {
                          onSuccess()
                          dropFromSelection(organizationId)
                        },
                        onError: handleMutationError,
                      }
                    )
                  }
                  rowSelection={rowSelection}
                  onRowSelectionChange={setRowSelection}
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
                    itemLabel="empresas"
                  />
                ) : null}
              </ListCard>
            )}
          </div>
        </div>
      </div>

      <DeleteItemsDialog
        items={deleteTarget.map((organization) => ({
          id: organization.id,
          title: organization.name,
          subtitle: organization.slug,
        }))}
        noun={["empresa", "empresas"]}
        description="A empresa e todos os dados associados serão excluídos. Esta ação não pode ser desfeita."
        maxItems={DELETE_ORGANIZATIONS_MAX}
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        onConfirm={handleConfirmDelete}
        isPending={deleteOrganizationsMutation.isPending}
      />
    </>
  )
}
