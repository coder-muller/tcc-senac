"use client"

import { useState } from "react"
import Link from "next/link"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import { documentTypeLabel } from "@/lib/customers/documents"
import { formatFileSize } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import type { OrganizationStorageDocument } from "@/server/documents/document-schema"
import { CustomerDocumentThumb } from "@/components/protected/customers/customer-document-thumb"
import { CustomerDocumentsRowActions } from "@/components/protected/customers/customer-documents-row-actions"
import { DocumentLabel } from "@/components/protected/customers/customer-documents-table"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

function isRowInteractive(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(target.closest("a, button, [role='menuitem'], input"))
  )
}

type StorageDocumentsTableProps = {
  documents: OrganizationStorageDocument[]
  canUpdate: boolean
  canDelete: boolean
  onOpen: (document: OrganizationStorageDocument) => Promise<void>
  onDownload: (document: OrganizationStorageDocument) => Promise<void>
  onRename: (
    document: OrganizationStorageDocument,
    label: string
  ) => Promise<void>
  onDelete: (documentId: string) => Promise<void>
  deletingDocumentId: string | null
}

export function StorageDocumentsTable({
  documents,
  canUpdate,
  canDelete,
  onOpen,
  onDownload,
  onRename,
  onDelete,
  deletingDocumentId,
}: StorageDocumentsTableProps) {
  const [editingId, setEditingId] = useState<string | null>(null)

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="px-4 text-muted-foreground">Arquivo</TableHead>
          <TableHead className="px-4 text-muted-foreground">Cliente</TableHead>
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
                      onOpen={() => {
                        void onOpen(document)
                      }}
                      onStartEdit={() => setEditingId(document.id)}
                      onCancelEdit={() => setEditingId(null)}
                      onSave={async (label) => {
                        await onRename(document, label)
                        setEditingId(null)
                      }}
                    />
                    <p className="truncate text-xs text-muted-foreground">
                      {format(document.createdAt, "d MMM yyyy", {
                        locale: ptBR,
                      })}
                    </p>
                  </div>
                </div>
              </TableCell>
              <TableCell className="px-4 py-3">
                <Link
                  href={`/customers/${document.customerId}/documents`}
                  className={cn(
                    "text-sm text-muted-foreground underline-offset-4",
                    "hover:text-foreground hover:underline",
                    "focus-visible:rounded-sm focus-visible:text-foreground focus-visible:underline focus-visible:outline-none"
                  )}
                >
                  {document.customerName}
                </Link>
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
                  onOpen={() => onOpen(document)}
                  onDownload={() => onDownload(document)}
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
