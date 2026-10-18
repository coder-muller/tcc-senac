"use client"

import type { CSSProperties } from "react"
import { useCallback, useEffect, useMemo, useState } from "react"
import type { RowSelectionState } from "@tanstack/react-table"
import { toast } from "sonner"

import { useOrganizationPermissions } from "@/hooks/use-organization-settings"
import { useOrganizationStorage } from "@/hooks/use-organization-storage"
import { formatFileSize } from "@/lib/formatters"
import { DeleteItemsDialog } from "@/components/protected/list/delete-items-dialog"
import { ListCard } from "@/components/protected/list/list-card"
import { ListPagination } from "@/components/protected/list/list-pagination"
import { ListEmptyState } from "@/components/protected/settings/shared/list-empty-state"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"
import { SettingsPageHeader } from "@/components/protected/settings/settings-page-header"
import { OrganizationPill } from "@/components/protected/settings/shared/organization-pill"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import {
  DELETE_DOCUMENTS_MAX,
  type OrganizationStorageDocument,
} from "@/server/documents/document-schema"

import { StorageDocumentsTable } from "./storage-documents-table"
import { StorageToolbar } from "./storage-toolbar"
import { StorageUsage } from "./storage-usage"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Folder01Icon,
  FilterRemoveIcon,
  SquareLock02Icon,
} from "@hugeicons/core-free-icons"

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function openPreservedTab() {
  const tab = window.open("about:blank", "_blank")

  if (tab) {
    tab.opener = null
  }

  return tab
}

function assignTabUrl(tab: Window | null, url: string, blockedMessage: string) {
  if (!tab) {
    toast.error(blockedMessage)
    return
  }

  tab.location.replace(url)
}

export function StorageSettings() {
  const {
    data: permissions,
    isLoading: isLoadingPermissions,
    error: permissionsError,
    refetch: refetchPermissions,
  } = useOrganizationPermissions()
  const canManageStorage = permissions?.canManageStorage ?? false

  const {
    documents,
    usedBytes,
    limitBytes,
    fileCount,
    total,
    page,
    limit,
    hasNextPage,
    hasPreviousPage,
    handlePageChange,
    search,
    searchInput,
    type,
    sort,
    handleSearchChange,
    handleTypeChange,
    handleSortChange,
    clearListFilters,
    isLoading,
    isFetching,
    isPlaceholder,
    error,
    refetch,
    getDocumentUrl,
    updateLabel,
    deleteDocument,
    deletingDocumentId,
    deleteDocumentsMutation,
  } = useOrganizationStorage({ enabled: canManageStorage })

  const canUpdate = canManageStorage
  const canDelete = canManageStorage

  const [deleteTarget, setDeleteTarget] = useState<
    OrganizationStorageDocument[]
  >([])
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})

  // Selection survives paging but not a new search, filter or sort: those
  // change which rows the selection was about.
  const filtersKey = JSON.stringify([search, type, sort])
  const [previousFiltersKey, setPreviousFiltersKey] = useState(filtersKey)

  if (filtersKey !== previousFiltersKey) {
    setPreviousFiltersKey(filtersKey)
    setRowSelection({})
  }

  // Selected rows may live on pages no longer on screen; remember every
  // document seen so the dialog can still name them.
  const [documentsById, setDocumentsById] = useState<
    ReadonlyMap<string, OrganizationStorageDocument>
  >(() => new Map())

  const unseenDocuments =
    documents?.filter(
      (document) => documentsById.get(document.id) !== document
    ) ?? []

  if (unseenDocuments.length > 0) {
    const next = new Map(documentsById)

    for (const document of unseenDocuments) {
      next.set(document.id, document)
    }

    setDocumentsById(next)
  }

  const selectedDocuments = useMemo(
    () =>
      Object.keys(rowSelection)
        .filter((id) => rowSelection[id])
        .map((id) => documentsById.get(id))
        .filter((document) => document !== undefined),
    [documentsById, rowSelection]
  )

  const handleRequestDelete = useCallback(
    (targets: OrganizationStorageDocument[]) => {
      if (targets.length > 0) {
        setDeleteTarget(targets)
        setIsDeleteOpen(true)
      }
    },
    []
  )

  const header = (
    <SettingsPageHeader
      title="Armazenamento"
      description="Arquivos enviados nos clientes e o espaço que ocupam."
      context={<OrganizationPill />}
      actions={
        isLoadingPermissions || (canManageStorage && isLoading) ? (
          <Skeleton className="h-16 w-full sm:w-60" />
        ) : canManageStorage ? (
          <StorageUsage
            usedBytes={usedBytes}
            limitBytes={limitBytes}
            fileCount={fileCount}
          />
        ) : undefined
      }
    />
  )

  const handleOpen = useCallback(
    async (document: OrganizationStorageDocument) => {
      const tab = openPreservedTab()

      try {
        const { url } = await getDocumentUrl({
          id: document.id,
          customerId: document.customerId,
          disposition: "inline",
        })
        assignTabUrl(tab, url, "O navegador bloqueou a abertura do arquivo.")
      } catch (openError) {
        tab?.close()
        toast.error(
          getErrorMessage(openError, "Não foi possível abrir o documento")
        )
      }
    },
    [getDocumentUrl]
  )

  const handleDownload = useCallback(
    async (document: OrganizationStorageDocument) => {
      const tab = openPreservedTab()

      try {
        const { url } = await getDocumentUrl({
          id: document.id,
          customerId: document.customerId,
          disposition: "attachment",
        })
        assignTabUrl(tab, url, "O navegador bloqueou o download do arquivo.")
      } catch (downloadError) {
        tab?.close()
        toast.error(
          getErrorMessage(downloadError, "Não foi possível baixar o documento")
        )
      }
    },
    [getDocumentUrl]
  )

  const handleDelete = useCallback(
    async (documentId: string) => {
      const document = documentsById.get(documentId)

      if (!document) return

      try {
        await deleteDocument({
          id: document.id,
          customerId: document.customerId,
        })
        // The row menu skips the batch dialog, so drop the id here or a
        // stale selection would send it to the server again.
        setRowSelection((current) => {
          if (!current[documentId]) return current
          const next = { ...current }
          delete next[documentId]
          return next
        })
        setDocumentsById((current) => {
          if (!current.has(documentId)) return current
          const next = new Map(current)
          next.delete(documentId)
          return next
        })
        toast.success("Documento excluído")
      } catch (deleteError) {
        toast.error(
          getErrorMessage(deleteError, "Não foi possível excluir o documento")
        )
        throw deleteError
      }
    },
    [deleteDocument, documentsById]
  )

  const handleRename = useCallback(
    async (document: OrganizationStorageDocument, label: string) => {
      try {
        await updateLabel({
          id: document.id,
          customerId: document.customerId,
          label,
        })
      } catch (renameError) {
        toast.error(
          getErrorMessage(renameError, "Não foi possível renomear o documento")
        )
        throw renameError
      }
    },
    [updateLabel]
  )

  function handleConfirmDelete() {
    const count = deleteTarget.length

    if (count === 0) {
      return
    }

    deleteDocumentsMutation.mutate(
      deleteTarget.map((document) => document.id),
      {
        onSuccess: () => {
          setIsDeleteOpen(false)
          setRowSelection({})
          toast.success(
            count === 1
              ? `${deleteTarget[0].label} foi excluído`
              : `${count} arquivos foram excluídos`
          )
        },
        onError: (error) => {
          toast.error(
            getErrorMessage(error, "Não foi possível excluir os arquivos")
          )
        },
      }
    )
  }

  // With the previous page held on screen, a failed fetch has nowhere to
  // draw itself; say so, or the URL and the rows quietly drift apart.
  useEffect(() => {
    if (!error || !documents) return

    // One fixed id: repeated failures update the toast instead of stacking.
    toast.error("Não foi possível atualizar a lista", {
      id: "storage-refetch-error",
      description: getErrorMessage(error, ""),
      action: {
        label: "Tentar de novo",
        onClick: () => void refetch(),
      },
    })
  }, [documents, error, refetch])

  if (isLoadingPermissions) {
    return (
      <div className="flex w-full flex-col gap-6">
        {header}
        <div className="list-enter" style={enterStyle(2)}>
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      </div>
    )
  }

  if (permissionsError) {
    return (
      <div className="flex w-full flex-col gap-6">
        {header}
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
      </div>
    )
  }

  if (!canManageStorage) {
    return (
      <div className="flex w-full flex-col gap-6">
        {header}
        <div className="list-enter" style={enterStyle(2)}>
          <Card size="sm">
            <CardContent>
              <ListEmptyState
                icon={SquareLock02Icon}
                title="Acesso restrito"
                description="Somente administradores podem ver o armazenamento desta empresa."
              />
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const isFiltering = search !== "" || type !== "all"

  const emptyState = (
    <Empty className="border-0 py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          {isFiltering ? (
            <HugeiconsIcon icon={FilterRemoveIcon} strokeWidth={2} />
          ) : (
            <HugeiconsIcon icon={Folder01Icon} strokeWidth={2} />
          )}
        </EmptyMedia>
        <EmptyTitle className="text-base">
          {isFiltering ? "Nenhum arquivo encontrado" : "Nenhum arquivo ainda"}
        </EmptyTitle>
        <EmptyDescription>
          {isFiltering
            ? "Nenhum arquivo corresponde à busca ou aos filtros aplicados."
            : "Os documentos enviados nos clientes aparecem aqui."}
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

  return (
    <>
      <div className="flex w-full flex-col gap-6">
        {header}

        <p role="status" className="sr-only">
          {isFetching && documents ? "Atualizando arquivos…" : ""}
        </p>

        <div className="flex flex-col gap-4">
          <div className="list-enter" style={enterStyle(2)}>
            <StorageToolbar
              search={searchInput}
              onSearchChange={handleSearchChange}
              type={type}
              sort={sort}
              onTypeChange={handleTypeChange}
              onSortChange={handleSortChange}
              selectedCount={selectedDocuments.length}
              onDeleteSelected={() => handleRequestDelete(selectedDocuments)}
              onClearSelection={() => setRowSelection({})}
              hotkeysEnabled={!isDeleteOpen}
            />
          </div>

          <div className="list-enter" style={enterStyle(3)}>
            {error && !documents ? (
              <Card size="sm">
                <CardContent>
                  <ListErrorState
                    title="Não foi possível carregar o armazenamento"
                    onRetry={() => void refetch()}
                  />
                </CardContent>
              </Card>
            ) : (
              <ListCard>
                <StorageDocumentsTable
                  documents={documents}
                  isLoading={isLoading}
                  isFetching={isFetching}
                  canUpdate={canUpdate}
                  canDelete={canDelete}
                  deletingDocumentId={deletingDocumentId}
                  rowSelection={rowSelection}
                  onRowSelectionChange={setRowSelection}
                  onOpen={handleOpen}
                  onDownload={handleDownload}
                  onRename={handleRename}
                  onDelete={handleDelete}
                  emptyState={emptyState}
                />

                {documents ? (
                  <ListPagination
                    page={page}
                    limit={limit}
                    total={total}
                    onPageChange={handlePageChange}
                    hasPreviousPage={hasPreviousPage}
                    hasNextPage={hasNextPage}
                    isPlaceholder={isPlaceholder}
                    itemLabel="arquivos"
                  />
                ) : null}
              </ListCard>
            )}
          </div>
        </div>
      </div>

      <DeleteItemsDialog
        items={deleteTarget.map((document) => ({
          id: document.id,
          title: document.label,
          subtitle: `${document.customerName} · ${formatFileSize(document.sizeBytes)}`,
        }))}
        noun={["arquivo", "arquivos"]}
        description="Os arquivos serão apagados do armazenamento de forma permanente. Registros do histórico que os anexavam ficam sem o anexo."
        maxItems={DELETE_DOCUMENTS_MAX}
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        onConfirm={handleConfirmDelete}
        isPending={deleteDocumentsMutation.isPending}
      />
    </>
  )
}
