"use client"

import type { CSSProperties } from "react"
import { toast } from "sonner"
import { FolderIcon, LockIcon } from "lucide-react"

import { useOrganizationStorage } from "@/hooks/use-organization-storage"
import { useOrganizationPermissions } from "@/hooks/use-organization-settings"
import { cn } from "@/lib/utils"
import type { OrganizationStorageDocument } from "@/server/documents/document-schema"
import { CustomersPagination } from "@/components/protected/customers/customers-pagination"
import { ListEmptyState } from "@/components/protected/settings/shared/list-empty-state"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"
import { SettingsPageHeader } from "@/components/protected/settings/settings-page-header"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

import { StorageDocumentsTable } from "./storage-documents-table"
import { StorageUsageCard } from "./storage-usage-card"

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

function StorageTableSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="flex flex-col gap-0">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-3 border-b px-4 py-3 last:border-b-0"
          >
            <Skeleton className="size-9 rounded-lg" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-12" />
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
    </div>
  )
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
    total,
    page,
    limit,
    hasNextPage,
    hasPreviousPage,
    handlePageChange,
    isLoading,
    isFetching,
    error,
    refetch,
    getDocumentUrl,
    updateLabel,
    deleteDocument,
    deletingDocumentId,
  } = useOrganizationStorage({ enabled: canManageStorage })

  const header = (
    <SettingsPageHeader
      title="Armazenamento"
      description="Espaço usado pelos arquivos desta organização."
    />
  )

  async function handleOpen(document: OrganizationStorageDocument) {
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
  }

  async function handleDownload(document: OrganizationStorageDocument) {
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
  }

  async function handleDelete(documentId: string) {
    const document = documents.find((item) => item.id === documentId)

    if (!document) return

    try {
      await deleteDocument({
        id: document.id,
        customerId: document.customerId,
      })
      toast.success("Documento excluído")
    } catch (deleteError) {
      toast.error(
        getErrorMessage(deleteError, "Não foi possível excluir o documento")
      )
      throw deleteError
    }
  }

  async function handleRename(
    document: OrganizationStorageDocument,
    label: string
  ) {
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
  }

  if (isLoadingPermissions) {
    return (
      <div className="flex w-full flex-col gap-4">
        {header}
        <div className="list-enter" style={enterStyle(2)}>
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
        <div className="list-enter" style={enterStyle(3)}>
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      </div>
    )
  }

  if (permissionsError) {
    return (
      <div className="flex w-full flex-col gap-4">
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
      <div className="flex w-full flex-col gap-4">
        {header}
        <div className="list-enter" style={enterStyle(2)}>
          <Card size="sm">
            <CardContent>
              <ListEmptyState
                icon={LockIcon}
                title="Acesso restrito"
                description="Somente administradores podem ver o armazenamento desta organização."
              />
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const isEmpty = !isLoading && !error && total === 0

  return (
    <div className="flex w-full flex-col gap-4">
      {header}

      {isLoading ? (
        <>
          <div className="list-enter" style={enterStyle(2)}>
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
          <div className="list-enter" style={enterStyle(3)}>
            <StorageTableSkeleton />
          </div>
        </>
      ) : null}

      {error ? (
        <div className="list-enter" style={enterStyle(2)}>
          <Card size="sm">
            <CardContent>
              <ListErrorState
                title="Não foi possível carregar o armazenamento"
                onRetry={() => void refetch()}
              />
            </CardContent>
          </Card>
        </div>
      ) : null}

      {!isLoading && !error ? (
        <div className="list-enter" style={enterStyle(2)}>
          <StorageUsageCard usedBytes={usedBytes} fileCount={total} />
        </div>
      ) : null}

      {isEmpty ? (
        <div className="list-enter" style={enterStyle(3)}>
          <Card size="sm">
            <CardContent>
              <ListEmptyState
                icon={FolderIcon}
                title="Nenhum arquivo ainda"
                description="Os documentos enviados nos clientes aparecem aqui, dos maiores para os menores."
              />
            </CardContent>
          </Card>
        </div>
      ) : null}

      {!isLoading && !error && total > 0 ? (
        <div
          className={cn(
            "list-enter overflow-hidden rounded-lg border",
            isFetching && "animate-pulse"
          )}
          style={enterStyle(3)}
        >
          <StorageDocumentsTable
            documents={documents}
            canUpdate
            canDelete
            onOpen={handleOpen}
            onDownload={handleDownload}
            onRename={handleRename}
            onDelete={handleDelete}
            deletingDocumentId={deletingDocumentId}
          />
          <CustomersPagination
            page={page}
            limit={limit}
            total={total}
            onPageChange={handlePageChange}
            hasPreviousPage={hasPreviousPage}
            hasNextPage={hasNextPage}
            itemLabel="arquivos"
          />
        </div>
      ) : null}
    </div>
  )
}
