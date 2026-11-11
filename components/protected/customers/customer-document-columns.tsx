"use client"

import { createColumnHelper } from "@tanstack/react-table"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import { documentTypeLabel } from "@/lib/customers/documents"
import { formatFileSize } from "@/lib/formatters"
import type { CustomerDocumentListItem } from "@/server/documents/document-schema"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"

import { DocumentLabel } from "./customer-document-label"
import { CustomerDocumentThumb } from "./customer-document-thumb"
import { CustomerDocumentsRowActions } from "./customer-documents-row-actions"
import { SkeletonRowMenu } from "@/components/protected/list/row-menu"
import { selectColumnDef } from "@/components/protected/list/list-select-column"
import { listTableFeatures } from "@/components/protected/list/list-table-features"

const columnHelper = createColumnHelper<
  typeof listTableFeatures,
  CustomerDocumentListItem
>()

// The file takes the widest share; type and size leave first on phones.
export const documentColumnClassName: Record<string, string> = {
  select: "w-10 pr-0 pl-4",
  file: "min-w-56 md:w-[56%]",
  type: "hidden w-[18%] md:table-cell",
  size: "hidden w-[18%] sm:table-cell whitespace-nowrap",
  actions: "w-14 pr-3 text-right",
}

export type CustomerDocumentColumnsProps = {
  canUpdate: boolean
  canDelete: boolean
  editingId: string | null
  deletingDocumentId: string | null
  onOpen: (document: CustomerDocumentListItem) => Promise<void>
  onDownload: (document: CustomerDocumentListItem) => Promise<void>
  onStartEdit: (document: CustomerDocumentListItem) => void
  onCancelEdit: () => void
  onRename: (document: CustomerDocumentListItem, label: string) => Promise<void>
  onDelete: (documentId: string) => Promise<void>
}

export function buildCustomerDocumentColumns({
  canUpdate,
  canDelete,
  editingId,
  deletingDocumentId,
  onOpen,
  onDownload,
  onStartEdit,
  onCancelEdit,
  onRename,
  onDelete,
}: CustomerDocumentColumnsProps) {
  return columnHelper.columns([
    columnHelper.display(
      selectColumnDef<CustomerDocumentListItem>({
        canSelect: canDelete,
        allLabel: "Selecionar todos os documentos carregados",
        rowLabel: (document) => `Selecionar ${document.label}`,
      })
    ),
    columnHelper.accessor("label", {
      id: "file",
      header: "Arquivo",
      cell: ({ row }) => {
        const document = row.original
        const isEditing = editingId === document.id

        return (
          <div className="flex min-w-0 items-center gap-3">
            <CustomerDocumentThumb
              contentType={document.contentType}
              label={document.label}
              previewUrl={document.previewUrl}
            />
            <div className="flex h-9 min-w-0 flex-col justify-center gap-0.5">
              <DocumentLabel
                key={isEditing ? `edit-${document.id}` : document.id}
                document={document}
                canUpdate={canUpdate}
                isEditing={isEditing}
                onOpen={(item) => {
                  void onOpen(item)
                }}
                onStartEdit={() => onStartEdit(document)}
                onCancelEdit={onCancelEdit}
                onSave={(label) => onRename(document, label)}
              />
              <div className="flex min-w-0 items-center gap-1.5">
                <p className="truncate text-xs text-muted-foreground">
                  {format(document.createdAt, "d MMM yyyy", { locale: ptBR })}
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
        )
      },
    }),
    columnHelper.accessor("contentType", {
      id: "type",
      header: "Tipo",
      cell: ({ getValue }) => (
        <span className="text-muted-foreground">
          {documentTypeLabel(getValue())}
        </span>
      ),
    }),
    columnHelper.accessor("sizeBytes", {
      id: "size",
      header: "Tamanho",
      cell: ({ getValue }) => (
        <span className="text-muted-foreground tabular-nums">
          {formatFileSize(getValue())}
        </span>
      ),
    }),
    columnHelper.display({
      id: "actions",
      cell: ({ row }) => {
        const document = row.original

        return (
          <CustomerDocumentsRowActions
            document={document}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onOpen={onOpen}
            onDownload={onDownload}
            onRename={onStartEdit}
            onDelete={onDelete}
            isDeleting={deletingDocumentId === document.id}
          />
        )
      },
    }),
  ])
}

export function CustomerDocumentSkeletonRows() {
  return Array.from({ length: 6 }, (_, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell className={documentColumnClassName.select}>
        <Skeleton className="size-4 rounded-[4px]" />
      </TableCell>
      <TableCell className={documentColumnClassName.file}>
        <div className="flex items-center gap-3">
          <Skeleton className="size-9 rounded-lg" />
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
      </TableCell>
      <TableCell className={documentColumnClassName.type}>
        <Skeleton className="h-3.5 w-12" />
      </TableCell>
      <TableCell className={documentColumnClassName.size}>
        <Skeleton className="h-3.5 w-16" />
      </TableCell>
      <TableCell className={documentColumnClassName.actions}>
        <SkeletonRowMenu />
      </TableCell>
    </TableRow>
  ))
}
