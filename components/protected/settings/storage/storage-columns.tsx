"use client"

import Link from "next/link"
import { createColumnHelper } from "@tanstack/react-table"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

import { documentTypeLabel } from "@/lib/customers/documents"
import { formatFileSize } from "@/lib/formatters"
import { DocumentLabel } from "@/components/protected/customers/customer-document-label"
import { CustomerDocumentThumb } from "@/components/protected/customers/customer-document-thumb"
import { CustomerDocumentsRowActions } from "@/components/protected/customers/customer-documents-row-actions"
import { selectColumnDef } from "@/components/protected/list/list-select-column"
import { listTableFeatures } from "@/components/protected/list/list-table-features"
import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"
import type { OrganizationStorageDocument } from "@/server/documents/document-schema"

const columnHelper = createColumnHelper<
  typeof listTableFeatures,
  OrganizationStorageDocument
>()

const SKELETON_ROWS = 5

// Shared with the skeleton rows so they swap in place once data lands.
// Size stays on every width: this screen exists to compare file sizes.
export const storageColumnClassName: Record<string, string> = {
  select: "w-10 pr-0 pl-4",
  file: "min-w-56 md:w-[44%]",
  customer: "hidden w-[22%] md:table-cell",
  type: "hidden w-[12%] lg:table-cell",
  size: "w-[14%] whitespace-nowrap",
  date: "hidden w-[14%] sm:table-cell whitespace-nowrap",
  actions: "w-14 pr-3 text-right",
}

export type StorageColumnsProps = {
  canUpdate: boolean
  canDelete: boolean
  editingId: string | null
  deletingDocumentId: string | null
  onOpen: (document: OrganizationStorageDocument) => Promise<void>
  onDownload: (document: OrganizationStorageDocument) => Promise<void>
  onStartEdit: (document: OrganizationStorageDocument) => void
  onCancelEdit: () => void
  onRename: (
    document: OrganizationStorageDocument,
    label: string
  ) => Promise<void>
  onDelete: (documentId: string) => Promise<void>
}

export function buildStorageColumns({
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
}: StorageColumnsProps) {
  return columnHelper.columns([
    columnHelper.display(
      selectColumnDef<OrganizationStorageDocument>({
        canSelect: canDelete,
        allLabel: "Selecionar todos os arquivos da página",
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
            <div className="flex h-9 min-w-0 flex-col justify-center">
              <DocumentLabel
                key={isEditing ? `edit-${document.id}` : document.id}
                document={document}
                canUpdate={canUpdate}
                isEditing={isEditing}
                onOpen={() => {
                  void onOpen(document)
                }}
                onStartEdit={() => onStartEdit(document)}
                onCancelEdit={onCancelEdit}
                onSave={(label) => onRename(document, label)}
              />
              <span className="block truncate text-xs text-muted-foreground md:hidden">
                {document.customerName}
              </span>
            </div>
          </div>
        )
      },
    }),
    columnHelper.accessor("customerName", {
      id: "customer",
      header: "Cliente",
      cell: ({ row }) => (
        <Link
          href={`/customers/${row.original.customerId}/documents`}
          className="block truncate text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          {row.original.customerName}
        </Link>
      ),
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
        <span className="tabular-nums">{formatFileSize(getValue())}</span>
      ),
    }),
    columnHelper.accessor("createdAt", {
      id: "date",
      header: "Enviado em",
      cell: ({ getValue }) => (
        <span className="text-muted-foreground tabular-nums">
          {format(getValue(), "d MMM yyyy", { locale: ptBR })}
        </span>
      ),
    }),
    columnHelper.display({
      id: "actions",
      cell: ({ row }) => {
        const document = row.original

        if (!canUpdate && !canDelete) {
          return null
        }

        return (
          // Shown by default; hidden until hover only where hovering
          // exists, so touch keeps it.
          <span className="inline-flex opacity-100 transition-opacity duration-150 group-focus-within/row:opacity-100 group-hover/row:opacity-100 has-aria-expanded:opacity-100 [@media(hover:hover)]:opacity-0">
            <CustomerDocumentsRowActions
              document={document}
              canUpdate={canUpdate}
              canDelete={canDelete}
              onOpen={() => onOpen(document)}
              onDownload={() => onDownload(document)}
              onRename={() => onStartEdit(document)}
              onDelete={onDelete}
              isDeleting={deletingDocumentId === document.id}
            />
          </span>
        )
      },
    }),
  ])
}

export function StorageSkeletonRows({
  showActions = true,
}: {
  showActions?: boolean
}) {
  return Array.from({ length: SKELETON_ROWS }, (_, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell className={storageColumnClassName.select}>
        <Skeleton className="size-4 rounded-[4px]" />
      </TableCell>
      <TableCell className={storageColumnClassName.file}>
        <div className="flex items-center gap-3">
          <Skeleton className="size-9 rounded-lg" />
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      </TableCell>
      <TableCell className={storageColumnClassName.customer}>
        <Skeleton className="h-3.5 w-28" />
      </TableCell>
      <TableCell className={storageColumnClassName.type}>
        <Skeleton className="h-3.5 w-12" />
      </TableCell>
      <TableCell className={storageColumnClassName.size}>
        <Skeleton className="h-3.5 w-16" />
      </TableCell>
      <TableCell className={storageColumnClassName.date}>
        <Skeleton className="h-3.5 w-20" />
      </TableCell>
      {showActions ? (
        <TableCell className={storageColumnClassName.actions} />
      ) : null}
    </TableRow>
  ))
}
