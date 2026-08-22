"use client"

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import { documentTypeLabel } from "@/lib/customers/documents"
import { formatFileSize } from "@/lib/formatters"
import { MAX_LABEL_LENGTH } from "@/lib/storage/upload-policy"
import { cn } from "@/lib/utils"
import type { CustomerDocumentListItem } from "@/server/documents/document-schema"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { CustomerDocumentThumb } from "./customer-document-thumb"
import { CustomerDocumentsRowActions } from "./customer-documents-row-actions"

const LABEL_CLICK_DELAY_MS = 250

function isRowInteractive(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(target.closest("a, button, [role='menuitem'], input"))
  )
}

type CustomerDocumentsTableProps = {
  documents: CustomerDocumentListItem[]
  canUpdate: boolean
  canDelete: boolean
  onOpen: (document: CustomerDocumentListItem) => Promise<void>
  onDownload: (document: CustomerDocumentListItem) => Promise<void>
  onRename: (document: CustomerDocumentListItem, label: string) => Promise<void>
  onDelete: (documentId: string) => Promise<void>
  deletingDocumentId: string | null
}

export function DocumentLabel({
  document,
  canUpdate,
  isEditing,
  onOpen,
  onStartEdit,
  onCancelEdit,
  onSave,
}: {
  document: CustomerDocumentListItem
  canUpdate: boolean
  isEditing: boolean
  onOpen: (document: CustomerDocumentListItem) => void
  onStartEdit: () => void
  onCancelEdit: () => void
  onSave: (label: string) => Promise<void>
}) {
  const [value, setValue] = useState(document.label)
  const [isSaving, setIsSaving] = useState(false)
  const openTimeoutRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (openTimeoutRef.current != null) {
        window.clearTimeout(openTimeoutRef.current)
      }
    }
  }, [])

  function clearPendingOpen() {
    if (openTimeoutRef.current == null) return
    window.clearTimeout(openTimeoutRef.current)
    openTimeoutRef.current = null
  }

  function handleLabelClick(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation()

    if (!canUpdate) {
      onOpen(document)
      return
    }

    clearPendingOpen()
    openTimeoutRef.current = window.setTimeout(() => {
      openTimeoutRef.current = null
      onOpen(document)
    }, LABEL_CLICK_DELAY_MS)
  }

  function handleLabelDoubleClick(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault()
    event.stopPropagation()
    if (!canUpdate) return
    clearPendingOpen()
    onStartEdit()
  }

  async function commit() {
    if (isSaving) return

    const next = value.trim()

    if (!next || next === document.label) {
      onCancelEdit()
      return
    }

    setIsSaving(true)
    try {
      await onSave(next)
    } catch {
      // Keep the typed value so the user can retry.
    } finally {
      setIsSaving(false)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault()
      event.stopPropagation()
      setValue(document.label)
      onCancelEdit()
      return
    }

    if (event.key === "Enter") {
      event.preventDefault()
      void commit()
    }
  }

  if (isEditing) {
    return (
      <input
        autoFocus
        value={value}
        maxLength={MAX_LABEL_LENGTH}
        disabled={isSaving}
        aria-label="Nome do documento"
        className="h-7 w-full rounded-md border border-input bg-transparent px-1.5 text-sm font-medium outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        onClick={(event) => event.stopPropagation()}
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          void commit()
        }}
      />
    )
  }

  return (
    <button
      type="button"
      className={cn(
        "truncate text-left text-sm font-medium outline-none focus-visible:underline focus-visible:underline-offset-2",
        canUpdate && "select-none"
      )}
      onClick={handleLabelClick}
      onDoubleClick={handleLabelDoubleClick}
    >
      {document.label}
    </button>
  )
}

export function CustomerDocumentsTable({
  documents,
  canUpdate,
  canDelete,
  onOpen,
  onDownload,
  onRename,
  onDelete,
  deletingDocumentId,
}: CustomerDocumentsTableProps) {
  const [editingId, setEditingId] = useState<string | null>(null)

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="px-4 text-muted-foreground">Arquivo</TableHead>
          <TableHead className="px-4 text-muted-foreground">Tipo</TableHead>
          <TableHead className="px-4 text-muted-foreground">Tamanho</TableHead>
          <TableHead className="w-12 px-4">
            <span className="sr-only">Ações</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {documents.map((document) => {
          const isEditing = editingId === document.id

          return (
            <TableRow
              key={document.id}
              className="group/row cursor-pointer"
              onClick={(event) => {
                if (isEditing || isRowInteractive(event.target)) return
                void onOpen(document)
              }}
            >
              <TableCell className="px-4 py-3">
                <div className="flex max-w-xs min-w-40 items-center gap-3">
                  <CustomerDocumentThumb
                    contentType={document.contentType}
                    label={document.label}
                    previewUrl={document.previewUrl}
                  />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <DocumentLabel
                      key={isEditing ? `edit-${document.id}` : document.id}
                      document={document}
                      canUpdate={canUpdate}
                      isEditing={isEditing}
                      onOpen={(item) => {
                        void onOpen(item)
                      }}
                      onStartEdit={() => setEditingId(document.id)}
                      onCancelEdit={() => setEditingId(null)}
                      onSave={async (label) => {
                        await onRename(document, label)
                        setEditingId(null)
                      }}
                    />
                    <div className="flex min-w-0 items-center gap-1.5">
                      <p className="truncate text-xs text-muted-foreground">
                        {format(document.createdAt, "d MMM yyyy", {
                          locale: ptBR,
                        })}
                      </p>
                      {document.historyId ? (
                        <Badge
                          variant="outline"
                          className="h-4 shrink-0 rounded-md px-1.5 text-[10px] font-medium text-muted-foreground"
                        >
                          Histórico
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                </div>
              </TableCell>
              <TableCell className="px-4 py-3">
                <span className="text-muted-foreground">
                  {documentTypeLabel(document.contentType)}
                </span>
              </TableCell>
              <TableCell className="px-4 py-3">
                <span className="text-muted-foreground tabular-nums">
                  {formatFileSize(document.sizeBytes)}
                </span>
              </TableCell>
              <TableCell className="w-12 px-4 py-3 text-right">
                <CustomerDocumentsRowActions
                  document={document}
                  canUpdate={canUpdate}
                  canDelete={canDelete}
                  onOpen={onOpen}
                  onDownload={onDownload}
                  onRename={() => {
                    if (!canUpdate) return
                    setEditingId(document.id)
                  }}
                  onDelete={onDelete}
                  isDeleting={deletingDocumentId === document.id}
                />
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
