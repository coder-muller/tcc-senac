"use client"

import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { customersKeys } from "@/hooks/use-customers"
import { DocumentTypeGlyph } from "@/lib/customers/documents"
import { MAX_LABEL_LENGTH } from "@/lib/storage/upload-policy"
import type { HistoryAttachment } from "@/server/customers/customer-history-schema"
import { deleteDocument } from "@/server/documents/delete-document"
import { getDocumentUrl } from "@/server/documents/get-document-url"
import { updateDocumentLabel } from "@/server/documents/update-document-label"
import { Button } from "@/components/ui/button"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  DownloadIcon,
  LinkSquare02Icon,
  EditIcon,
  DeleteIcon,
} from "@hugeicons/core-free-icons"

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

type HistoryAttachmentChipsProps = {
  customerId: string
  attachments: HistoryAttachment[]
  canUpdate: boolean
  canDelete: boolean
}

export function HistoryAttachmentChips({
  customerId,
  attachments,
  canUpdate,
  canDelete,
}: HistoryAttachmentChipsProps) {
  const queryClient = useQueryClient()
  const [openingId, setOpeningId] = useState<string | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [renaming, setRenaming] = useState<HistoryAttachment | null>(null)
  const [renameValue, setRenameValue] = useState("")
  const [isRenaming, setIsRenaming] = useState(false)
  const [deleting, setDeleting] = useState<HistoryAttachment | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  async function invalidateRelated() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: customersKeys.history(customerId),
      }),
      queryClient.invalidateQueries({
        queryKey: customersKeys.documents(customerId),
      }),
    ])
  }

  async function openAttachment(
    attachment: HistoryAttachment,
    disposition: "inline" | "attachment"
  ) {
    const tab = disposition === "inline" ? openPreservedTab() : null
    const response = await getDocumentUrl({
      id: attachment.id,
      customerId,
      disposition,
    })

    if ("error" in response) {
      tab?.close()
      throw new Error(response.error)
    }

    if (disposition === "inline") {
      assignTabUrl(
        tab,
        response.data.url,
        "Permita pop-ups para abrir o arquivo"
      )
      return
    }

    assignTabUrl(
      openPreservedTab(),
      response.data.url,
      "Permita pop-ups para baixar o arquivo"
    )
  }

  async function handleOpen(attachment: HistoryAttachment) {
    setOpeningId(attachment.id)
    try {
      await openAttachment(attachment, "inline")
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível abrir o arquivo"
      )
    } finally {
      setOpeningId(null)
    }
  }

  async function handleDownload(attachment: HistoryAttachment) {
    setDownloadingId(attachment.id)
    try {
      await openAttachment(attachment, "attachment")
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível baixar o arquivo"
      )
    } finally {
      setDownloadingId(null)
    }
  }

  async function handleRename() {
    if (!renaming) return
    const next = renameValue.trim()
    if (!next || next === renaming.label) {
      setRenaming(null)
      return
    }

    setIsRenaming(true)
    try {
      const response = await updateDocumentLabel({
        id: renaming.id,
        customerId,
        label: next,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      await invalidateRelated()
      setRenaming(null)
      toast.success("Documento renomeado")
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível renomear o documento"
      )
    } finally {
      setIsRenaming(false)
    }
  }

  async function handleDelete() {
    if (!deleting) return

    setIsDeleting(true)
    try {
      const response = await deleteDocument({
        id: deleting.id,
        customerId,
      })

      if ("error" in response) {
        throw new Error(response.error)
      }

      await invalidateRelated()
      setDeleting(null)
      toast.success("Documento excluído")
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível excluir o documento"
      )
    } finally {
      setIsDeleting(false)
    }
  }

  if (attachments.length === 0) return null

  return (
    <>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {attachments.map((attachment) => {
          const isOpening = openingId === attachment.id

          return (
            <li key={attachment.id}>
              <ContextMenu>
                <ContextMenuTrigger
                  render={
                    <button
                      type="button"
                      title={attachment.label}
                      aria-label={`Abrir ${attachment.label}`}
                      disabled={isOpening}
                      onClick={() => void handleOpen(attachment)}
                      className="inline-flex max-w-[12rem] items-center gap-1.5 rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-foreground transition-[background-color,transform] duration-150 ease-out hover:bg-muted active:scale-[0.96] disabled:opacity-60"
                    />
                  }
                >
                  {isOpening ? (
                    <Spinner className="size-3" />
                  ) : (
                    <DocumentTypeGlyph
                      contentType={attachment.contentType}
                      className="size-3 shrink-0 text-muted-foreground"
                    />
                  )}
                  <span className="truncate">{attachment.label}</span>
                </ContextMenuTrigger>
                <ContextMenuContent>
                  <ContextMenuGroup>
                    <ContextMenuItem
                      disabled={isOpening}
                      onClick={() => void handleOpen(attachment)}
                    >
                      {isOpening ? (
                        <Spinner />
                      ) : (
                        <HugeiconsIcon
                          icon={LinkSquare02Icon}
                          strokeWidth={2}
                        />
                      )}
                      Abrir
                    </ContextMenuItem>
                    <ContextMenuItem
                      disabled={downloadingId === attachment.id}
                      onClick={() => void handleDownload(attachment)}
                    >
                      {downloadingId === attachment.id ? (
                        <Spinner />
                      ) : (
                        <HugeiconsIcon icon={DownloadIcon} strokeWidth={2} />
                      )}
                      Baixar
                    </ContextMenuItem>
                    {canUpdate ? (
                      <ContextMenuItem
                        onClick={() => {
                          setRenameValue(attachment.label)
                          setRenaming(attachment)
                        }}
                      >
                        <HugeiconsIcon icon={EditIcon} strokeWidth={2} />
                        Renomear
                      </ContextMenuItem>
                    ) : null}
                  </ContextMenuGroup>
                  {canDelete ? (
                    <>
                      <ContextMenuSeparator />
                      <ContextMenuItem
                        variant="destructive"
                        onClick={() => setDeleting(attachment)}
                      >
                        <HugeiconsIcon icon={DeleteIcon} strokeWidth={2} />
                        Excluir
                      </ContextMenuItem>
                    </>
                  ) : null}
                </ContextMenuContent>
              </ContextMenu>
            </li>
          )
        })}
      </ul>

      <ResponsiveDialog
        open={renaming != null}
        onOpenChange={(open) => {
          if (!open && !isRenaming) setRenaming(null)
        }}
      >
        <ResponsiveDialogContent
          className="sm:max-w-sm"
          bar={{
            title: "Renomear documento",
            submit: {
              label: "Salvar",
              onClick: () => void handleRename(),
              pending: isRenaming,
              disabled: isRenaming || renameValue.trim().length === 0,
            },
            pending: isRenaming,
          }}
        >
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>Renomear documento</ResponsiveDialogTitle>
          </ResponsiveDialogHeader>
          <Input
            value={renameValue}
            maxLength={MAX_LABEL_LENGTH}
            disabled={isRenaming}
            aria-label="Nome do documento"
            onChange={(event) => setRenameValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault()
                void handleRename()
              }
            }}
          />
          <ResponsiveDialogFooter>
            <Button
              type="button"
              variant="ghost"
              disabled={isRenaming}
              onClick={() => setRenaming(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={isRenaming || renameValue.trim().length === 0}
              onClick={() => void handleRename()}
              className="duration-[160ms] ease-out active:scale-[0.96]"
            >
              {isRenaming ? <Spinner /> : null}
              Salvar
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      <CustomAlertDialog
        open={deleting != null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setDeleting(null)
        }}
        title="Excluir documento?"
        description={
          deleting ? (
            <>
              Essa ação remove{" "}
              <span className="font-medium text-foreground">
                {deleting.label}
              </span>{" "}
              de forma permanente.
            </>
          ) : (
            ""
          )
        }
        confirmation={deleting?.label}
        confirmLabel="Excluir documento"
        isPending={isDeleting}
        pendingLabel="Excluindo..."
        onConfirm={() => {
          void handleDelete()
        }}
      />
    </>
  )
}
