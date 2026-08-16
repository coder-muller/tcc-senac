"use client"

import { useState } from "react"
import { FolderIcon } from "lucide-react"
import { toast } from "sonner"

import { useCustomerDocuments } from "@/hooks/use-customer-documents"
import { resolveFileContentType } from "@/lib/customers/documents"
import {
  MAX_FILE_SIZE_BYTES,
  MAX_FILES_PER_DROP,
} from "@/lib/storage/upload-policy"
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
import { CustomerRenameDocumentDialog } from "./customer-rename-document-dialog"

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

function putFile(
  url: string,
  file: File,
  contentType: string,
  onProgress: (progress: number) => void
) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open("PUT", url)
    xhr.setRequestHeader("Content-Type", contentType)
    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return
      onProgress(Math.round((event.loaded / event.total) * 100))
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve()
        return
      }

      reject(new Error("Não foi possível enviar o arquivo. Tente novamente."))
    }
    xhr.onerror = () => {
      reject(new Error("Não foi possível enviar o arquivo. Tente novamente."))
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
    isLoading,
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
  const [renaming, setRenaming] = useState<CustomerDocumentListItem | null>(
    null
  )
  const [isRenaming, setIsRenaming] = useState(false)

  const isEmpty = !isLoading && !error && documents.length === 0

  function updateUpload(id: string, patch: Partial<PendingDocumentUpload>) {
    setUploads((current) =>
      current.map((upload) =>
        upload.id === id ? { ...upload, ...patch } : upload
      )
    )
  }

  async function startUpload(upload: PendingDocumentUpload) {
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

      await putFile(url, upload.file, upload.contentType, (progress) => {
        updateUpload(upload.id, { progress })
      })

      await completeUpload({
        key,
        originalName: upload.file.name,
      })

      setUploads((current) => current.filter((item) => item.id !== upload.id))
    } catch (uploadError) {
      updateUpload(upload.id, {
        state: "error",
        error: getErrorMessage(
          uploadError,
          "Não foi possível enviar o arquivo. Tente novamente."
        ),
      })
    }
  }

  function handleFiles(files: File[]) {
    const remainingSlots = MAX_FILES_PER_DROP - uploads.length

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

    setUploads((current) => [...current, ...accepted])
    for (const upload of accepted) {
      void startUpload(upload)
    }
  }

  async function handleOpen(document: CustomerDocumentListItem) {
    try {
      const { url } = await getDocumentUrl({
        id: document.id,
        disposition: "inline",
      })
      window.open(url, "_blank", "noopener,noreferrer")
    } catch (openError) {
      toast.error(
        getErrorMessage(openError, "Não foi possível abrir o arquivo.")
      )
    }
  }

  async function handleDownload(document: CustomerDocumentListItem) {
    try {
      const { url } = await getDocumentUrl({
        id: document.id,
        disposition: "attachment",
      })
      window.open(url, "_blank", "noopener,noreferrer")
    } catch (downloadError) {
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

  async function handleRename(label: string) {
    if (!renaming) return

    setIsRenaming(true)
    try {
      await updateLabel({ id: renaming.id, label })
      toast.success("Nome atualizado")
      setRenaming(null)
    } catch (renameError) {
      toast.error(
        getErrorMessage(renameError, "Não foi possível renomear o documento")
      )
    } finally {
      setIsRenaming(false)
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
          const upload = uploads.find((item) => item.id === id)
          if (!upload) return
          void startUpload(upload)
        }}
        onDismiss={(id) => {
          setUploads((current) => current.filter((item) => item.id !== id))
        }}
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

      {!isLoading && !error && documents.length > 0 ? (
        <div className="overflow-hidden rounded-lg border">
          <CustomerDocumentsTable
            documents={documents}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onOpen={handleOpen}
            onDownload={handleDownload}
            onRename={setRenaming}
            onDelete={handleDelete}
            deletingDocumentId={deletingDocumentId}
          />
        </div>
      ) : null}

      <CustomerRenameDocumentDialog
        isOpen={renaming !== null}
        label={renaming?.label ?? ""}
        isSubmitting={isRenaming}
        onClose={() => {
          if (isRenaming) return
          setRenaming(null)
        }}
        onSubmit={handleRename}
      />
    </section>
  )
}
