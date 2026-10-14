"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import type { CustomerDocumentListItem } from "@/server/documents/document-schema"
import { Button } from "@/components/ui/button"
import { CustomAlertDialog } from "@/components/ui/custom-alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Spinner } from "@/components/ui/spinner"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  DownloadIcon,
  LinkSquare02Icon,
  MoreHorizontalCircle01Icon,
  EditIcon,
  DeleteIcon,
} from "@hugeicons/core-free-icons"

type CustomerDocumentsRowActionsProps = {
  document: CustomerDocumentListItem
  canUpdate: boolean
  canDelete: boolean
  onOpen: (document: CustomerDocumentListItem) => Promise<void>
  onDownload: (document: CustomerDocumentListItem) => Promise<void>
  onRename: (document: CustomerDocumentListItem) => void
  onDelete: (documentId: string) => Promise<void>
  isDeleting: boolean
}

export function CustomerDocumentsRowActions({
  document,
  canUpdate,
  canDelete,
  onOpen,
  onDownload,
  onRename,
  onDelete,
  isDeleting,
}: CustomerDocumentsRowActionsProps) {
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [isOpening, setIsOpening] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)

  async function handleOpen() {
    setIsOpening(true)
    try {
      await onOpen(document)
    } finally {
      setIsOpening(false)
    }
  }

  async function handleDownload() {
    setIsDownloading(true)
    try {
      await onDownload(document)
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Ações para ${document.label}`}
              className={cn(
                "text-muted-foreground transition-opacity duration-150",
                menuOpen
                  ? "opacity-100"
                  : "md:pointer-events-none md:opacity-0 md:group-hover/row:pointer-events-auto md:group-hover/row:opacity-100 md:focus-visible:pointer-events-auto md:focus-visible:opacity-100"
              )}
            >
              <HugeiconsIcon
                icon={MoreHorizontalCircle01Icon}
                strokeWidth={2}
              />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuItem
              disabled={isOpening}
              onClick={() => void handleOpen()}
            >
              {isOpening ? (
                <Spinner />
              ) : (
                <HugeiconsIcon icon={LinkSquare02Icon} strokeWidth={2} />
              )}
              Abrir
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={isDownloading}
              onClick={() => void handleDownload()}
            >
              {isDownloading ? (
                <Spinner />
              ) : (
                <HugeiconsIcon icon={DownloadIcon} strokeWidth={2} />
              )}
              Baixar
            </DropdownMenuItem>
            {canUpdate ? (
              <DropdownMenuItem onClick={() => onRename(document)}>
                <HugeiconsIcon icon={EditIcon} strokeWidth={2} />
                Renomear
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuGroup>
          {canDelete ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={isDeleting}
                onClick={() => setDeleteOpen(true)}
              >
                {isDeleting ? (
                  <Spinner />
                ) : (
                  <HugeiconsIcon icon={DeleteIcon} strokeWidth={2} />
                )}
                {isDeleting ? "Excluindo..." : "Excluir"}
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <CustomAlertDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Excluir documento?"
        description={
          <>
            Essa ação remove{" "}
            <span className="font-medium text-foreground">
              {document.label}
            </span>{" "}
            de forma permanente.
          </>
        }
        confirmation={document.label}
        confirmLabel="Excluir documento"
        isPending={isDeleting}
        pendingLabel="Excluindo..."
        onConfirm={() => {
          void (async () => {
            try {
              await onDelete(document.id)
              setDeleteOpen(false)
            } catch {
              // Keep the dialog open so the user can retry.
            }
          })()
        }}
      />
    </>
  )
}
