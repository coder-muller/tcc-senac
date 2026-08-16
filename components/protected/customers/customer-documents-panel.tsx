"use client"

import { useRef, useState } from "react"
import { FolderIcon } from "lucide-react"
import { toast } from "sonner"

import { useCustomerDocuments } from "@/hooks/use-customer-documents"
import { resolveFileContentType } from "@/lib/customers/documents"
import {
  MAX_FILE_SIZE_BYTES,
  MAX_FILES_PER_DROP,
} from "@/lib/storage/upload-policy"
import { cn } from "@/lib/utils"
import type { CustomerDocumentListItem } from "@/server/documents/document-schema"
import { ListErrorState } from "@/components/protected/settings/shared/list-error-state"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"

import { CustomerDocumentsDropzone } from "./customer-documents-dropzone"
import { CustomerDocumentsTable } from "./customer-documents-table"
import {
  CustomerDocumentsUploads,
  type PendingDocumentUpload,
} from "./customer-documents-uploads"
import { CustomersPagination } from "./customers-pagination"

type CustomerDocumentsPanelProps = {
  customerId: string
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function DocumentsTableSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="flex flex-col gap-0">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-3 border-b px-4 py-3 last:border-b-0"
          >
            <Skeleton className="size-9 rounded-lg" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-4 w-12" />
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
    </div>
  )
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

function isAbortError(error: unknown) {
  return error instanceof DOMException
    ? error.name === "AbortError"
    : error instanceof Error && error.name === "AbortError"
}

function putFile(
  url: string,
  file: File,
  contentType: string,
  onProgress: (progress: number) => void,
  signal: AbortSignal
) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"))
      return
    }

    const xhr = new XMLHttpRequest()
    xhr.open("PUT", url)
    xhr.setRequestHeader("Content-Type", contentType)

    const abort = () => {
      xhr.abort()
    }

    signal.addEventListener("abort", abort, { once: true })

    const cleanup = () => {
      signal.removeEventListener("abort", abort)
    }

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return
      onProgress(Math.round((event.loaded / event.total) * 100))
    }
    xhr.onload = () => {
      cleanup()
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve()
        return
      }

      reject(new Error("Não foi possível enviar o arquivo. Tente novamente."))
    }
    xhr.onerror = () => {
      cleanup()
      reject(new Error("Não foi possível enviar o arquivo. Tente novamente."))
    }
    xhr.onabort = () => {
      cleanup()
      reject(new DOMException("Aborted", "AbortError"))
    }
    xhr.send(file)
  })
}

export function CustomerDocumentsPanel({
  customerId,
  canCreate,
  canUpdate,
  canDelete,
}: CustomerDocumentsPanelProps) {
  const {
    documents,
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
    createUploadUrl,
    completeUpload,
    getDocumentUrl,
    updateLabel,
    deleteDocument,
    deletingDocumentId,
  } = useCustomerDocuments(customerId)

  const [isDragging, setIsDragging] = useState(false)
  const [uploads, setUploads] = useState<PendingDocumentUpload[]>([])
  const uploadsRef = useRef<PendingDocumentUpload[]>([])
  const abortByIdRef = useRef(new Map<string, AbortController>())

  const isEmpty = !isLoading && !error && total === 0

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

  async function handleOpen(document: CustomerDocumentListItem) {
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
  }

  async function handleDownload(document: CustomerDocumentListItem) {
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
  }

  async function handleDelete(documentId: string) {
    try {
      await deleteDocument(documentId)
      toast.success("Documento excluído")
    } catch (deleteError) {
      toast.error(
        getErrorMessage(deleteError, "Não foi possível excluir o documento")
      )
      throw deleteError
    }
  }

  async function handleRename(
    document: CustomerDocumentListItem,
    label: string
  ) {
    try {
      await updateLabel({ id: document.id, label })
    } catch (renameError) {
      toast.error(
        getErrorMessage(renameError, "Não foi possível renomear o documento")
      )
      throw renameError
    }
  }

  return (
    <section
      role="tabpanel"
      id="customer-panel-documents"
      aria-labelledby="customer-tab-documents"
      className="flex flex-col gap-6"
    >
      {canCreate ? (
        <CustomerDocumentsDropzone
          isDragging={isDragging}
          onDraggingChange={setIsDragging}
          onFiles={handleFiles}
        />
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

      {isLoading ? <DocumentsTableSkeleton /> : null}

      {error ? (
        <ListErrorState
          title="Não foi possível carregar os documentos"
          onRetry={() => void refetch()}
        />
      ) : null}

      {isEmpty ? (
        <Empty className="border-0">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderIcon />
            </EmptyMedia>
            <EmptyTitle>Nenhum documento</EmptyTitle>
            <EmptyDescription>
              {canCreate
                ? "Solte arquivos acima para guardar exames, contratos e fotos deste cliente."
                : "Ainda não há documentos neste cliente."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : null}

      {!isLoading && !error && total > 0 ? (
        <div
          className={cn(
            "overflow-hidden rounded-lg border",
            isFetching && "animate-pulse"
          )}
        >
          <CustomerDocumentsTable
            documents={documents}
            canUpdate={canUpdate}
            canDelete={canDelete}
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
            itemLabel="documentos"
          />
        </div>
      ) : null}
    </section>
  )
}
