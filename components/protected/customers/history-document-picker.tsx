"use client"

import { useState } from "react"
import { CheckIcon } from "lucide-react"

import { documentTypeLabel } from "@/lib/customers/documents"
import { cn } from "@/lib/utils"
import { useCustomerDocumentLibrary } from "@/hooks/use-customer-documents"
import type { CustomerDocumentListItem } from "@/server/documents/document-schema"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"

import { CustomerDocumentThumb } from "./customer-document-thumb"

type HistoryDocumentPickerProps = {
  customerId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  currentHistoryId?: string | null
  attachedIds: string[]
  remainingSlots: number
  onConfirm: (documents: CustomerDocumentListItem[]) => void
}

function linkedHint(
  document: CustomerDocumentListItem,
  currentHistoryId?: string | null
) {
  if (!document.historyId) return null
  if (document.historyId === currentHistoryId) return "Já neste registro"
  return "Já vinculado a outro registro"
}

export function HistoryDocumentPicker({
  customerId,
  open,
  onOpenChange,
  currentHistoryId,
  attachedIds,
  remainingSlots,
  onConfirm,
}: HistoryDocumentPickerProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const library = useCustomerDocumentLibrary(customerId, open)
  const documents = library.data?.data ?? []

  const attached = new Set(attachedIds)

  function toggle(document: CustomerDocumentListItem) {
    if (document.historyId && document.historyId !== currentHistoryId) return
    if (attached.has(document.id)) return

    setSelectedIds((current) =>
      current.includes(document.id)
        ? current.filter((id) => id !== document.id)
        : [...current, document.id]
    )
  }

  function handleOpenChange(next: boolean) {
    if (!next) setSelectedIds([])
    onOpenChange(next)
  }

  const selectedDocuments = documents.filter((document) =>
    selectedIds.includes(document.id)
  )
  const overLimit = selectedDocuments.length > remainingSlots

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Escolher documento</DialogTitle>
          <DialogDescription>
            Vincule um arquivo já enviado neste cliente. Documentos de outro
            registro ficam visíveis, mas não podem ser escolhidos.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-80 overflow-y-auto overscroll-contain rounded-md border">
          {library.isLoading ? (
            <div className="flex items-center justify-center gap-2 px-3 py-8 text-sm text-muted-foreground">
              <Spinner />
              Carregando documentos...
            </div>
          ) : documents.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              Nenhum documento neste cliente.
            </p>
          ) : (
            <ul className="flex flex-col">
              {documents.map((document) => {
                const hint = linkedHint(document, currentHistoryId)
                const alreadyAttached = attached.has(document.id)
                const disabled = Boolean(hint) || alreadyAttached
                const selected = selectedIds.includes(document.id)
                const reason = alreadyAttached ? "Já neste registro" : hint

                return (
                  <li key={document.id} className="border-b last:border-b-0">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => toggle(document)}
                      className={cn(
                        "flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors duration-150",
                        disabled
                          ? "cursor-not-allowed opacity-60"
                          : "hover:bg-muted/60",
                        selected && "bg-muted/80"
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-4 shrink-0 items-center justify-center rounded-sm border",
                          selected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input bg-background"
                        )}
                        aria-hidden
                      >
                        {selected ? <CheckIcon className="size-3" /> : null}
                      </span>
                      <CustomerDocumentThumb
                        contentType={document.contentType}
                        label={document.label}
                        previewUrl={document.previewUrl}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {document.label}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {reason ?? documentTypeLabel(document.contentType)}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => handleOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={selectedDocuments.length === 0 || overLimit}
            onClick={() => {
              onConfirm(selectedDocuments)
              handleOpenChange(false)
            }}
            className="duration-[160ms] ease-out active:scale-[0.96]"
          >
            Anexar
            {selectedDocuments.length > 0
              ? ` (${selectedDocuments.length})`
              : null}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
