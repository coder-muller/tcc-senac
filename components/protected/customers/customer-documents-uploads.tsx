"use client"

import { RefreshCcwIcon, XIcon } from "lucide-react"

import { documentTypeIcon, documentTypeLabel } from "@/lib/customers/documents"
import { formatFileSize } from "@/lib/formatters"
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment"
import { Spinner } from "@/components/ui/spinner"

export type PendingDocumentUpload = {
  id: string
  file: File
  contentType: string
  progress: number
  state: "uploading" | "error"
  error?: string
}

type CustomerDocumentsUploadsProps = {
  uploads: PendingDocumentUpload[]
  onRetry: (id: string) => void
  onDismiss: (id: string) => void
}

export function CustomerDocumentsUploads({
  uploads,
  onRetry,
  onDismiss,
}: CustomerDocumentsUploadsProps) {
  if (uploads.length === 0) return null

  return (
    <ul className="flex flex-col gap-2">
      {uploads.map((upload) => {
        const Icon = documentTypeIcon(upload.contentType)
        const typeLabel = documentTypeLabel(upload.contentType)
        const isError = upload.state === "error"
        const description = isError
          ? (upload.error ?? "Não foi possível enviar. Tente novamente.")
          : `Enviando · ${upload.progress}%`

        return (
          <li key={upload.id}>
            <Attachment
              state={isError ? "error" : "uploading"}
              className="w-full max-w-none"
            >
              <AttachmentMedia>
                {isError ? (
                  <Icon />
                ) : (
                  <Spinner aria-label={`Enviando ${upload.file.name}`} />
                )}
              </AttachmentMedia>
              <AttachmentContent>
                <AttachmentTitle>{upload.file.name}</AttachmentTitle>
                <AttachmentDescription>
                  {isError
                    ? description
                    : `${typeLabel} · ${formatFileSize(upload.file.size)} · ${description}`}
                </AttachmentDescription>
              </AttachmentContent>
              <AttachmentActions>
                {isError ? (
                  <AttachmentAction
                    aria-label={`Tentar enviar ${upload.file.name} de novo`}
                    onClick={() => onRetry(upload.id)}
                  >
                    <RefreshCcwIcon />
                  </AttachmentAction>
                ) : null}
                <AttachmentAction
                  aria-label={
                    isError
                      ? `Descartar ${upload.file.name}`
                      : `Cancelar envio de ${upload.file.name}`
                  }
                  onClick={() => onDismiss(upload.id)}
                >
                  <XIcon />
                </AttachmentAction>
              </AttachmentActions>
            </Attachment>
          </li>
        )
      })}
    </ul>
  )
}
