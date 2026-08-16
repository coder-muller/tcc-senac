"use client"

import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import { documentTypeIcon, documentTypeLabel } from "@/lib/customers/documents"
import { formatFileSize } from "@/lib/formatters"
import type { CustomerDocumentListItem } from "@/server/documents/document-schema"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { CustomerDocumentsRowActions } from "./customer-documents-row-actions"

type CustomerDocumentsTableProps = {
  documents: CustomerDocumentListItem[]
  canUpdate: boolean
  canDelete: boolean
  onOpen: (document: CustomerDocumentListItem) => Promise<void>
  onDownload: (document: CustomerDocumentListItem) => Promise<void>
  onRename: (document: CustomerDocumentListItem) => void
  onDelete: (documentId: string) => Promise<void>
  deletingDocumentId: string | null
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
          const Icon = documentTypeIcon(document.contentType)

          return (
            <TableRow key={document.id} className="group/row">
              <TableCell className="px-4 py-3">
                <div className="flex max-w-xs min-w-40 items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="truncate text-sm font-medium">
                      {document.label}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {format(document.createdAt, "d MMM yyyy", {
                        locale: ptBR,
                      })}
                    </p>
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
                  onRename={onRename}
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
