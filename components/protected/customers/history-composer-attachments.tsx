"use client"
import { DocumentTypeGlyph, documentTypeLabel } from "@/lib/customers/documents"
import { formatFileSize } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import type {
  DraftHistoryAttachment,
  PendingHistoryUpload,
} from "@/hooks/use-history-composer-attachments"
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment"
import { Spinner } from "@/components/ui/spinner"
import { HugeiconsIcon } from "@hugeicons/react"
import { ReloadIcon, Cancel01Icon } from "@hugeicons/core-free-icons"

type HistoryComposerAttachmentsProps = {
  items: DraftHistoryAttachment[]
  disabled?: boolean
  className?: string
  onRemoveExisting: (id: string) => void
  onDismissUpload: (id: string) => void
  onRetryUpload: (id: string) => void
}

function pendingState(
  upload: PendingHistoryUpload
): "uploading" | "error" | "done" {
  if (upload.state === "error") return "error"
  if (upload.state === "uploading") return "uploading"
  return "done"
}

export function HistoryComposerAttachments({
  items,
  disabled,
  className,
  onRemoveExisting,
  onDismissUpload,
  onRetryUpload,
}: HistoryComposerAttachmentsProps) {
  if (items.length === 0) return null

  return (
    <AttachmentGroup className={cn("gap-2", className)}>
      {items.map((item) => {
        if (item.kind === "existing") {
          const { document } = item

          return (
            <Attachment
              key={document.id}
              size="xs"
              orientation="vertical"
              state="done"
              className="w-16!"
            >
              <AttachmentMedia>
                <DocumentTypeGlyph contentType={document.contentType} />
              </AttachmentMedia>
              <AttachmentContent>
                <AttachmentTitle>{document.label}</AttachmentTitle>
                <AttachmentDescription>
                  {documentTypeLabel(document.contentType)}
                </AttachmentDescription>
              </AttachmentContent>
              <AttachmentActions className="group-data-[orientation=vertical]/attachment:top-1 group-data-[orientation=vertical]/attachment:right-1">
                <AttachmentAction
                  aria-label={`Remover ${document.label} deste registro`}
                  disabled={disabled}
                  onClick={() => onRemoveExisting(document.id)}
                >
                  <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
                </AttachmentAction>
              </AttachmentActions>
            </Attachment>
          )
        }

        const { upload } = item
        const state = pendingState(upload)
        const typeLabel = documentTypeLabel(upload.contentType)
        const showImage = Boolean(upload.previewUrl) && state !== "error"

        return (
          <Attachment
            key={upload.id}
            size="xs"
            orientation="vertical"
            state={state}
            className="w-16!"
          >
            <AttachmentMedia variant={showImage ? "image" : "icon"}>
              {state === "uploading" ? (
                <Spinner aria-label={`Enviando ${upload.file.name}`} />
              ) : showImage ? (
                // Object URLs aren't in next/image remotePatterns.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={upload.previewUrl ?? undefined} alt="" />
              ) : (
                <DocumentTypeGlyph contentType={upload.contentType} />
              )}
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>{upload.file.name}</AttachmentTitle>
              <AttachmentDescription>
                {state === "error"
                  ? (upload.error ?? "Não foi possível enviar.")
                  : state === "uploading"
                    ? `${upload.progress}%`
                    : `${typeLabel} · ${formatFileSize(upload.file.size)}`}
              </AttachmentDescription>
            </AttachmentContent>
            <AttachmentActions className="group-data-[orientation=vertical]/attachment:top-1 group-data-[orientation=vertical]/attachment:right-1">
              {state === "error" ? (
                <AttachmentAction
                  aria-label={`Tentar enviar ${upload.file.name} de novo`}
                  disabled={disabled}
                  onClick={() => onRetryUpload(upload.id)}
                >
                  <HugeiconsIcon icon={ReloadIcon} strokeWidth={2} />
                </AttachmentAction>
              ) : null}
              <AttachmentAction
                aria-label={
                  state === "uploading"
                    ? `Cancelar envio de ${upload.file.name}`
                    : `Remover ${upload.file.name}`
                }
                onClick={() => onDismissUpload(upload.id)}
              >
                <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
              </AttachmentAction>
            </AttachmentActions>
          </Attachment>
        )
      })}
    </AttachmentGroup>
  )
}
