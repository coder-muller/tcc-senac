"use client"

import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react"
import { useParams } from "next/navigation"
import type { RowSelectionState } from "@tanstack/react-table"
import { toast } from "sonner"

import { useCustomer } from "@/hooks/use-customer"
import { useCustomerDocuments } from "@/hooks/use-customer-documents"
import { resolveFileContentType } from "@/lib/customers/documents"
import { formatFileSize } from "@/lib/formatters"
import {
  MAX_FILE_SIZE_BYTES,
  MAX_FILES_PER_DROP,
} from "@/lib/storage/upload-policy"
import { isAbortError, putFile } from "@/lib/storage/put-file"
import {
  DELETE_DOCUMENTS_MAX,
  type CustomerDocumentFilter,
  type CustomerDocumentListItem,
  type CustomerDocumentSort,
} from "@/server/documents/document-schema"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"

import {
  buildCustomerDocumentColumns,
  CustomerDocumentSkeletonRows,
  documentColumnClassName,
} from "./customer-document-columns"
import { CustomerDocumentsDropzone } from "./customer-documents-dropzone"
import {
  CustomerDocumentsUploads,
  type PendingDocumentUpload,
} from "./customer-documents-uploads"
import { CustomerSectionHeader } from "./customer-section-header"
import { ListPagination } from "@/components/protected/list/list-pagination"
import { DeleteItemsDialog } from "@/components/protected/list/delete-items-dialog"
import { ListCard, ListNoResults } from "@/components/protected/list/list-card"
import {
  ListFilterMenu,
  type FilterOption,
} from "@/components/protected/list/list-filter-menu"
import { ListTable } from "@/components/protected/list/list-table"
import { ListToolbar } from "@/components/protected/list/list-toolbar"

const filterOptions: FilterOption<CustomerDocumentFilter>[] = [
  { value: "all", label: "Todos os tipos" },
  { value: "image", label: "Imagens" },
  { value: "pdf", label: "PDFs" },
]

const sortOptions: FilterOption<CustomerDocumentSort>[] = [
  { value: "recent", label: "Mais recentes" },
  { value: "oldest", label: "Mais antigos" },
  { value: "name", label: "Nome" },
]

function enterStyle(index: number): CSSProperties {
  return { "--enter-index": index } as CSSProperties
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function formatDocumentCount(count: number) {
  return count === 1 ? "1 documento" : `${count} documentos`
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

export function CustomerDocumentsPage() {
  const { customerId } = useParams<{ customerId: string }>()
  const { permissions } = useCustomer(customerId)
  const canCreate = permissions?.canCreate ?? false
  const canUpdate = permissions?.canUpdate ?? false
  const canDelete = permissions?.canDelete ?? false

  const {
    documents,
    total,
    limit,
    page,
    hasNextPage,
    hasPreviousPage,
    isLoading,
    isFetching,
    isPlaceholder,
    error,
    refetch,
    search,
    searchInput,
    setSearchInput,
    filter,
    sort,
    isFiltering,
    setFilter,
    setSort,
    setPage,
    clearFilters,
    createUploadUrl,
    completeUpload,
    getDocumentUrl,
    updateLabel,
    deleteDocument,
    deleteMutation,
    deleteManyMutation,
  } = useCustomerDocuments(customerId)

  const [isDragging, setIsDragging] = useState(false)
  const [uploads, setUploads] = useState<PendingDocumentUpload[]>([])
  const uploadsRef = useRef<PendingDocumentUpload[]>([])
  const abortByIdRef = useRef(new Map<string, AbortController>())

  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})

  // The rows on screen are the only ones the toolbar can count and the
  // dialog can name, so the selection lives on one page under one filter.
  const listKey = JSON.stringify([search, filter, sort, page])
  const [previousListKey, setPreviousListKey] = useState(listKey)

  if (listKey !== previousListKey) {
    setPreviousListKey(listKey)
    setRowSelection({})
  }
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CustomerDocumentListItem[]>(
    []
  )
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  // With nothing stored and nothing narrowing the list, the dropzone is the
  // whole section; the table only appears once there is something to list.
  const isEmpty = !isLoading && !error && total === 0 && !isFiltering

  function replaceUploads(
    updater: (current: PendingDocumentUpload[]) => PendingDocumentUpload[]
  ) {
    const next = updater(uploadsRef.current)
    uploadsRef.current = next
    setUploads(next)
  }

  function updateUpload(id: string, patch: Partial<PendingDocumentUpload>) {
    replaceUploads((current) =>
      current.map((upload) =>
        upload.id === id ? { ...upload, ...patch } : upload
      )
    )
  }

  function dismissUpload(id: string) {
    abortByIdRef.current.get(id)?.abort()
    abortByIdRef.current.delete(id)
    replaceUploads((current) => current.filter((item) => item.id !== id))
  }

  async function startUpload(upload: PendingDocumentUpload) {
    const controller = new AbortController()
    abortByIdRef.current.get(upload.id)?.abort()
    abortByIdRef.current.set(upload.id, controller)

    updateUpload(upload.id, {
      state: "uploading",
      progress: 0,
      error: undefined,
    })

    try {
      const { url, key } = await createUploadUrl({
        contentType: upload.contentType,
        size: upload.file.size,
      })

      if (controller.signal.aborted) return

      await putFile(
        url,
        upload.file,
        upload.contentType,
        (progress) => {
          updateUpload(upload.id, { progress })
        },
        controller.signal
      )

      if (controller.signal.aborted) return

      await completeUpload({
        key,
        originalName: upload.file.name,
      })

      if (controller.signal.aborted) return

      abortByIdRef.current.delete(upload.id)
      replaceUploads((current) =>
        current.filter((item) => item.id !== upload.id)
      )
    } catch (uploadError) {
      if (controller.signal.aborted || isAbortError(uploadError)) {
        return
      }

      updateUpload(upload.id, {
        state: "error",
        error: getErrorMessage(
          uploadError,
          "Não foi possível enviar o arquivo. Tente novamente."
        ),
      })
    } finally {
      if (abortByIdRef.current.get(upload.id) === controller) {
        abortByIdRef.current.delete(upload.id)
      }
    }
  }

  function handleFiles(files: File[]) {
    const remainingSlots = MAX_FILES_PER_DROP - uploadsRef.current.length

    if (remainingSlots <= 0) {
      toast.error("Aguarde os envios atuais ou envie no máximo 10 por vez.")
      return
    }

    const selected = files.slice(0, remainingSlots)
    const skippedForLimit = files.length - selected.length
    const accepted: PendingDocumentUpload[] = []

    for (const file of selected) {
      const contentType = resolveFileContentType(file)

      if (!contentType) {
        toast.error(
          `${file.name}: tipo não permitido. Envie JPEG, PNG, WebP, HEIC ou PDF.`
        )
        continue
      }

      if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
        toast.error(`${file.name}: arquivo maior que 50 MB.`)
        continue
      }

      accepted.push({
        id: crypto.randomUUID(),
        file,
        contentType,
        progress: 0,
        state: "uploading",
      })
    }

    if (skippedForLimit > 0) {
      toast.error("Envie no máximo 10 arquivos por vez.")
    }

    if (accepted.length === 0) return

    replaceUploads((current) => [...current, ...accepted])
    for (const upload of accepted) {
      void startUpload(upload)
    }
  }

  const handleOpen = useCallback(
    async (document: CustomerDocumentListItem) => {
      const tab = openPreservedTab()

      try {
        const { url } = await getDocumentUrl({
          id: document.id,
          disposition: "inline",
        })
        assignTabUrl(tab, url, "Permita pop-ups para abrir o arquivo.")
      } catch (openError) {
        tab?.close()
        toast.error(
          getErrorMessage(openError, "Não foi possível abrir o arquivo.")
        )
      }
    },
    [getDocumentUrl]
  )

  const handleDownload = useCallback(
    async (document: CustomerDocumentListItem) => {
      const tab = openPreservedTab()

      try {
        const { url } = await getDocumentUrl({
          id: document.id,
          disposition: "attachment",
        })
        assignTabUrl(tab, url, "Permita pop-ups para baixar o arquivo.")
      } catch (downloadError) {
        tab?.close()
        toast.error(
          getErrorMessage(downloadError, "Não foi possível baixar o arquivo.")
        )
      }
    },
    [getDocumentUrl]
  )

  const handleDelete = useCallback(
    async (documentId: string) => {
      try {
        await deleteDocument(documentId)
        // The row menu skips the batch dialog, so drop the id here or a
        // stale selection would send it to the server again.
        setRowSelection((current) => {
          if (!current[documentId]) return current
          const next = { ...current }
          delete next[documentId]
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
    [deleteDocument]
  )

  const handleRename = useCallback(
    async (document: CustomerDocumentListItem, label: string) => {
      try {
        await updateLabel({ id: document.id, label })
        setEditingId(null)
      } catch (renameError) {
        toast.error(
          getErrorMessage(renameError, "Não foi possível renomear o documento")
        )
        throw renameError
      }
    },
    [updateLabel]
  )

  const handleStartEdit = useCallback(
    (document: CustomerDocumentListItem) => {
      if (!canUpdate) return
      setEditingId(document.id)
    },
    [canUpdate]
  )

  const handleCancelEdit = useCallback(() => setEditingId(null), [])

  const documentById = useMemo(
    () => new Map((documents ?? []).map((document) => [document.id, document])),
    [documents]
  )
  const selectedDocuments = useMemo(
    () =>
      Object.keys(rowSelection).flatMap((id) => {
        const document = documentById.get(id)
        return document ? [document] : []
      }),
    [documentById, rowSelection]
  )

  async function handleConfirmDelete() {
    try {
      await deleteManyMutation.mutateAsync(
        deleteTarget.map((document) => document.id)
      )
      toast.success(
        deleteTarget.length === 1
          ? "Documento excluído"
          : `${deleteTarget.length} documentos excluídos`
      )
      setIsDeleteOpen(false)
      setRowSelection({})
    } catch (mutationError) {
      toast.error(
        getErrorMessage(mutationError, "Não foi possível excluir os documentos")
      )
    }
  }

  const deletingDocumentId = deleteMutation.isPending
    ? (deleteMutation.variables ?? null)
    : null

  const columns = useMemo(
    () =>
      buildCustomerDocumentColumns({
        canUpdate,
        canDelete,
        editingId,
        deletingDocumentId,
        onOpen: handleOpen,
        onDownload: handleDownload,
        onStartEdit: handleStartEdit,
        onCancelEdit: handleCancelEdit,
        onRename: handleRename,
        onDelete: handleDelete,
      }),
    [
      canDelete,
      canUpdate,
      deletingDocumentId,
      editingId,
      handleCancelEdit,
      handleDelete,
      handleDownload,
      handleOpen,
      handleRename,
      handleStartEdit,
    ]
  )

  const isDeleting = deleteManyMutation.isPending

  return (
    <>
      <section aria-label="Documentos" className="flex flex-col gap-4">
        <div className="list-enter" style={enterStyle(1)}>
          <CustomerSectionHeader
            title="Documentos"
            summary={
              !isLoading && !error && total > 0
                ? formatDocumentCount(total)
                : undefined
            }
          />
        </div>

        {isEmpty ? (
          <div className="flex list-enter flex-col gap-4" style={enterStyle(2)}>
            {canCreate ? (
              <CustomerDocumentsDropzone
                variant="empty"
                isDragging={isDragging}
                onDraggingChange={setIsDragging}
                onFiles={handleFiles}
              />
            ) : (
              <ListCard>
                <div className="px-6 py-12 text-center">
                  <p className="text-base font-medium">
                    Nenhum documento ainda
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Exames, contratos e fotos deste cliente aparecem aqui.
                  </p>
                </div>
              </ListCard>
            )}
            <CustomerDocumentsUploads
              uploads={uploads}
              onRetry={(id) => {
                const upload = uploadsRef.current.find((item) => item.id === id)
                if (!upload) return
                void startUpload(upload)
              }}
              onDismiss={dismissUpload}
            />
          </div>
        ) : (
          <>
            {canCreate ? (
              <div className="list-enter" style={enterStyle(2)}>
                <CustomerDocumentsDropzone
                  variant="compact"
                  isDragging={isDragging}
                  onDraggingChange={setIsDragging}
                  onFiles={handleFiles}
                />
              </div>
            ) : null}

            <CustomerDocumentsUploads
              uploads={uploads}
              onRetry={(id) => {
                const upload = uploadsRef.current.find((item) => item.id === id)
                if (!upload) return
                void startUpload(upload)
              }}
              onDismiss={dismissUpload}
            />

            <div className="list-enter" style={enterStyle(3)}>
              <ListToolbar
                search={searchInput}
                onSearchChange={setSearchInput}
                placeholder="Buscar documento"
                searchLabel="Buscar documento por nome"
                selectedCount={selectedDocuments.length}
                selectionLabel="Ações para os documentos selecionados"
                onDeleteSelected={() => {
                  setDeleteTarget(selectedDocuments)
                  setIsDeleteOpen(true)
                }}
                onClearSelection={() => setRowSelection({})}
                hotkeysEnabled={!isDeleteOpen && editingId === null}
              >
                <ListFilterMenu
                  isFiltering={filter !== "all"}
                  groups={[
                    {
                      label: "Mostrar",
                      value: filter,
                      options: filterOptions,
                      onChange: (value) =>
                        setFilter(value as CustomerDocumentFilter),
                    },
                    {
                      label: "Ordenar por",
                      value: sort,
                      options: sortOptions,
                      onChange: (value) =>
                        setSort(value as CustomerDocumentSort),
                    },
                  ]}
                />
              </ListToolbar>
            </div>

            <div className="list-enter" style={enterStyle(4)}>
              <ListCard>
                {error && !documents ? (
                  <ListErrorState
                    title="Não foi possível carregar os documentos"
                    onRetry={refetch}
                  />
                ) : (
                  <>
                    <ListTable
                      columns={columns}
                      data={documents}
                      getRowId={(document) => document.id}
                      isLoading={isLoading}
                      isFetching={isFetching}
                      rowSelection={rowSelection}
                      onRowSelectionChange={setRowSelection}
                      enableRowSelection={canDelete}
                      columnClassName={documentColumnClassName}
                      skeletonRows={<CustomerDocumentSkeletonRows />}
                      emptyState={
                        <ListNoResults
                          search={search}
                          description="Nenhum documento corresponde aos filtros."
                          onClear={clearFilters}
                        />
                      }
                      onRowClick={(document) => {
                        if (editingId === document.id) return
                        void handleOpen(document)
                      }}
                    />

                    {documents ? (
                      <ListPagination
                        page={page}
                        limit={limit}
                        total={total}
                        onPageChange={setPage}
                        hasPreviousPage={hasPreviousPage}
                        hasNextPage={hasNextPage}
                        isPlaceholder={isPlaceholder}
                        itemLabel="documentos"
                      />
                    ) : null}
                  </>
                )}
              </ListCard>
            </div>
          </>
        )}
      </section>

      <DeleteItemsDialog
        items={deleteTarget.map((document) => ({
          id: document.id,
          title: document.label,
          subtitle: formatFileSize(document.sizeBytes),
        }))}
        noun={["documento", "documentos"]}
        description="Os arquivos serão apagados do armazenamento de forma permanente. Registros do histórico que os anexavam ficam sem o anexo."
        maxItems={DELETE_DOCUMENTS_MAX}
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        onConfirm={() => void handleConfirmDelete()}
        isPending={isDeleting}
      />
    </>
  )
}
