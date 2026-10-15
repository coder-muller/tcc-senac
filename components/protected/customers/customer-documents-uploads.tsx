"use client"
import { DocumentTypeGlyph, documentTypeLabel } from "@/lib/customers/documents"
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
import { HugeiconsIcon } from "@hugeicons/react"
import { ReloadIcon, Cancel01Icon } from "@hugeicons/core-free-icons"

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
                  <DocumentTypeGlyph contentType={upload.contentType} />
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
                    <HugeiconsIcon icon={ReloadIcon} strokeWidth={2} />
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
                  <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
                </AttachmentAction>
              </AttachmentActions>
            </Attachment>
          </li>
        )
      })}
    </ul>
  )
}
